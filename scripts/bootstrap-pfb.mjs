import { readFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const projectId = env.projectcId;
const password = env.ADMIN_PASSWORD;
const username = env.ADMIN_USERNAME;
const email = username.includes("@") ? username : `${username}@integration2u.com`;
const base = `https://${projectId}.supabase.co`;

async function authAdmin(path, init = {}) {
  const response = await fetch(`${base}/auth/v1${path}`, {
    ...init,
    headers: {
      apikey: env.secretKey,
      Authorization: `Bearer ${env.secretKey}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { ok: response.ok, status: response.status, body };
}

const listed = await authAdmin(`/admin/users?page=1&per_page=200`);
if (!listed.ok) {
  console.error("list users failed", listed.status, listed.body);
  process.exit(1);
}

const users = listed.body.users ?? listed.body ?? [];
let user = users.find((item) => item.email?.toLowerCase() === email.toLowerCase());

if (!user) {
  const created = await authAdmin("/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Professor", phone: "" },
    }),
  });
  if (!created.ok) {
    console.error("create user failed", created.status, created.body);
    process.exit(1);
  }
  user = created.body;
  console.log("created auth user", user.id);
} else {
  const updated = await authAdmin(`/admin/users/${user.id}`, {
    method: "PUT",
    body: JSON.stringify({
      password,
      email_confirm: true,
      user_metadata: { full_name: "Professor", phone: "" },
    }),
  });
  if (!updated.ok) {
    console.error("update user failed", updated.status, updated.body);
    process.exit(1);
  }
  user = updated.body;
  console.log("updated auth user", user.id);
}

const client = new pg.Client({
  connectionString: `postgresql://postgres.${projectId}:${encodeURIComponent(env.dbPassword)}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

await client.query(
  `
  insert into public.pfb_profiles (id, full_name, phone)
  values ($1, 'Professor', '')
  on conflict (id) do update set full_name = excluded.full_name
  `,
  [user.id],
);

await client.query(
  `
  insert into public.pfb_user_roles (user_id, role)
  values ($1, 'STUDENT'), ($1, 'ADMIN')
  on conflict (user_id, role) do nothing
  `,
  [user.id],
);

const coach = await client.query(
  `
  insert into public.pfb_coaches (profile_id, display_name, bio, phone, email, is_active)
  values ($1, 'Personal Flex', 'Aulas particulares de basquete.', '', $2, true)
  on conflict (profile_id) do update
    set display_name = excluded.display_name,
        email = excluded.email,
        is_active = true
  returning id
  `,
  [user.id, email],
);
const coachId = coach.rows[0].id;

await client.query(
  `
  insert into public.pfb_business_settings (coach_id, pix_holder_name, pix_key_type, pix_key, bank_name, pix_instructions)
  values ($1, 'Personal Flex Basquete', 'EMAIL', $2, 'Banco demonstração', 'Pagamento via Pix. O crédito só libera depois da confirmação.')
  on conflict (coach_id) do update
    set pix_holder_name = excluded.pix_holder_name,
        pix_key_type = excluded.pix_key_type,
        pix_key = excluded.pix_key,
        bank_name = excluded.bank_name,
        pix_instructions = excluded.pix_instructions
  `,
  [coachId, email],
);

const packages = [
  ["Individual", "INDIVIDUAL", 27000, 5, 6, 1],
  ["Dupla", "DUO", 45000, 5, 6, 2],
  ["Trio", "TRIO", 63000, 5, 6, 3],
];

for (const [name, modality, price, credits, months, sort] of packages) {
  await client.query(
    `
    insert into public.pfb_packages (coach_id, name, modality, price_cents, credit_quantity, validity_months, is_active, sort_order)
    select $1, $2, $3::public.pfb_modality, $4, $5, $6, true, $7
    where not exists (
      select 1 from public.pfb_packages
      where coach_id = $1 and modality = $3::public.pfb_modality
    )
    `,
    [coachId, name, modality, price, credits, months, sort],
  );
}

const summary = await client.query(`
  select
    (select count(*)::int from public.pfb_packages) as packages,
    (select count(*)::int from public.pfb_coaches) as coaches,
    (select count(*)::int from public.pfb_user_roles where role = 'ADMIN') as admins
`);
await client.end();

console.log("email", email);
console.log("summary", summary.rows[0]);
