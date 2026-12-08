import { createHmac, timingSafeEqual } from "crypto";

export const adminCookieName = "pfb-admin";

function credentials() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;
  return { username, password };
}

function same(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function adminSessionToken() {
  const creds = credentials();
  if (!creds) return null;
  return createHmac("sha256", creds.password).update(`pfb:${creds.username}`).digest("hex");
}

export function checkProfessor(username: string, password: string) {
  const creds = credentials();
  if (!creds) return "missing" as const;
  if (!same(username, creds.username) || !same(password, creds.password)) return "invalid" as const;
  return "ok" as const;
}
