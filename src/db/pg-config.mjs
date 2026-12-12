// @ts-check
// Connection settings for PostgreSQL (Supabase in production), shared by the website (src/db/index.ts),
// the build-time migration (scripts/db-migrate.mjs) and command-line scripts (scripts/script-db.ts).
import { rootCertificates } from "node:tls";

/**
 * Supabase Root 2021 CA (valid until April 2031), from Supabase's official download
 * (supabase-downloads…/prod/ssl/prod-ca-2021.crt, also in Supabase → Project Settings → Database).
 * Supabase signs its database and connection-pooler certificates with it, so connections are
 * encrypted and the server's identity is checked.
 */
const SUPABASE_CA = `-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----
`;

/** The connection string: DATABASE_URL, or POSTGRES_URL as set by Vercel's Supabase integration. */
export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

/**
 * Options for a pg Pool. Every remote host is encrypted. DATABASE_SSL=verify also checks the server's
 * certificate (public authorities plus Supabase's CA); DATABASE_SSL=disable turns encryption off
 * (local servers only).
 * @param {string} url
 * @param {number} max
 */
export function poolConfig(url, max) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(explain(new Error("invalid connection string"), url));
  }
  if (!/^postgres(ql)?:$/.test(parsed.protocol)) throw new Error(explain(new Error("invalid connection string"), url));
  // SSL is configured here rather than by URL parameters, because pg reads "sslmode=require" as a
  // full certificate check against the public authorities only. Remote connections are always
  // encrypted, as in the LA Luxury Gold store; DATABASE_SSL=verify also checks the certificate
  // against the public authorities plus Supabase's own CA.
  const mode = (process.env.DATABASE_SSL || parsed.searchParams.get("sslmode") || "").toLowerCase();
  for (const key of ["sslmode", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat"]) parsed.searchParams.delete(key);
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsed.hostname) || parsed.hostname.endsWith(".local");
  const verify = ["verify", "verify-full", "verify-ca"].includes(mode);
  /** @type {false | import("node:tls").ConnectionOptions} */
  let ssl;
  if (mode === "disable" || (local && !verify && mode !== "no-verify" && mode !== "require")) ssl = false;
  else if (verify) ssl = { rejectUnauthorized: true, ca: [...rootCertificates, SUPABASE_CA] };
  else ssl = { rejectUnauthorized: false };
  return {
    connectionString: parsed.toString(),
    ssl,
    max,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 20_000,
  };
}

/**
 * The innermost error (Drizzle wraps the driver's error as "Failed query: ...").
 * @param {unknown} err
 */
function rootError(err) {
  let root = err;
  for (let i = 0; i < 5 && root instanceof Error && root.cause; i++) root = root.cause;
  return root;
}

/**
 * Plain-English tips for a database failure. Contains no connection details, so it is safe to show
 * on the admin sign-in page.
 * @param {unknown} err
 * @param {string} [url]
 * @returns {string[]}
 */
export function explainTips(err, url = databaseUrl()) {
  const root = rootError(err);
  const msg = root instanceof Error ? root.message : String(root);
  const code = /** @type {{ code?: string }} */ (root ?? {}).code ?? "";
  const tips = [];
  if (/^https?:\/\//i.test(url)) tips.push("DATABASE_URL is the Supabase project web address. It needs the database connection string instead: Supabase → Connect → Transaction pooler, which starts with postgresql://");
  else if (/\[YOUR-PASSWORD\]/i.test(url)) tips.push("The connection string still contains [YOUR-PASSWORD]. Replace it with your database password.");
  else if (/invalid connection string/.test(msg)) tips.push("DATABASE_URL isn't a valid connection string. Copy it again from Supabase → Connect → Transaction pooler.");
  if (/password authentication failed/i.test(msg)) tips.push("Supabase rejected the password. Use the DATABASE password (Supabase → Project Settings → Database → Reset database password), not your Supabase login. A password of only letters and numbers avoids copy-paste problems.");
  if (/tenant or user not found/i.test(msg)) tips.push('Supabase couldn\'t find the project. Check the user name is "postgres.<project-ref>" and the region in the address matches your project.');
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(msg + code)) tips.push("The database address couldn't be found. Copy the connection string again from Supabase → Connect → Transaction pooler.");
  if (/ENETUNREACH|EHOSTUNREACH/i.test(msg + code)) tips.push("The direct database address isn't reachable from Vercel. Use the Transaction pooler connection string (port 6543) instead.");
  if (/timeout|ETIMEDOUT|ECONNREFUSED/i.test(msg + code)) tips.push("The database didn't answer. Use the Transaction pooler connection string (port 6543), and check the Supabase project isn't paused.");
  if (/certificate|SELF_SIGNED|UNABLE_TO_VERIFY|ERR_TLS/i.test(msg + code)) tips.push("The database's security certificate couldn't be verified. Check the connection string, or remove DATABASE_SSL=verify in Vercel and redeploy.");
  if (code === "42P01" || /relation .* does not exist/i.test(msg)) tips.push("The database is empty: the store's tables haven't been created in it yet. Redeploy in Vercel (Deployments → ⋯ next to the latest one → Redeploy); each deploy creates the tables. Or paste supabase/setup.sql into Supabase → SQL Editor and click Run, then redeploy.");
  if (/tenant or user not found|password authentication failed|ENOTFOUND|getaddrinfo/i.test(msg + code)) tips.push("Switched to a new Supabase project? The website only starts using a new DATABASE_URL after a redeploy in Vercel.");
  return tips;
}

/**
 * A plain-English explanation of a connection failure, for the build log and the admin.
 * Never includes the password.
 * @param {unknown} err
 * @param {string} [url]
 */
export function explain(err, url = databaseUrl()) {
  const root = rootError(err);
  const msg = root instanceof Error ? root.message : String(root);
  if (msg.includes("\n  → ")) return msg; // already explained
  const tips = explainTips(err, url);
  const safe = msg.replace(/postgres(ql)?:\/\/[^\s"']+/gi, "[connection string]");
  return tips.length ? `${safe}\n  → ${tips.join("\n  → ")}` : safe;
}

// Row Level Security on every table, with no policies: Supabase's public Data API (its anon and
// authenticated keys) can then read or change nothing. The website connects as the tables' owner,
// which RLS does not restrict. Runs on every deploy, so tables added later are covered too.
export const LOCK_DOWN = `
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;`;
