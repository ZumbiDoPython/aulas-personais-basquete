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

const sql = readFileSync(
  new URL("../supabase/migrations/20261208120000_pfb_schema.sql", import.meta.url),
  "utf8",
);

const password = encodeURIComponent(env.dbPassword);
const hosts = [
  `postgresql://postgres.${env.projectcId}:${password}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${env.projectcId}:${password}@aws-0-us-east-1.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres:${password}@db.${env.projectcId}.supabase.co:5432/postgres`,
];

let lastError;
for (const connectionString of hosts) {
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 12000,
  });
  try {
    await client.connect();
    console.log("connected");
    await client.query(sql);
    const tables = await client.query(`
      select table_name
      from information_schema.tables
      where table_schema = 'public' and table_name like 'pfb_%'
      order by table_name
    `);
    console.log("tables", tables.rows.map((row) => row.table_name).join(", "));
    await client.end();
    process.exit(0);
  } catch (error) {
    lastError = error;
    console.log("failed", error.message.slice(0, 180));
    try {
      await client.end();
    } catch {
      // ignore
    }
  }
}

console.error("could not apply schema", lastError?.message);
process.exit(1);
