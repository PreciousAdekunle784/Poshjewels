/**
 * Creates (or resets the password of) an administrator from the command line, for when no one can
 * sign in. Run where the database is reachable:
 *   npm run admin:create -- --email owner@example.com --name "Owner" --role super_admin
 * The password is read from the ADMIN_PASSWORD environment variable or prompted for; never a default.
 */
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { openDb, schema } from "./script-db";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

function hash(password: string) {
  const salt = randomBytes(16);
  return new Promise<string>((resolve, reject) =>
    scryptCb(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 32768 * 8 * 2 }, (e, key) => (e ? reject(e) : resolve(["scrypt", 32768, 8, 1, salt.toString("base64url"), key.toString("base64url")].join("$")))),
  );
}

async function main() {
  const email = arg("email")?.toLowerCase();
  const name = arg("name") ?? "Administrator";
  const role = (arg("role") ?? "super_admin") as "super_admin" | "store_manager" | "order_manager" | "content_manager";
  if (!email) throw new Error("Pass --email");
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question("Password (12+ characters): ");
    rl.close();
  }
  if (!password || password.length < 12) throw new Error("Password must be at least 12 characters.");
  const { db, close } = await openDb();
  try {
    const passwordHash = await hash(password);
    const [existing] = await db.select().from(schema.admins).where(eq(schema.admins.email, email));
    if (existing) {
      await db.update(schema.admins).set({ passwordHash, active: true, updatedAt: new Date() }).where(eq(schema.admins.id, existing.id));
      await db.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, existing.id));
      console.log(`Password reset for ${email}.`);
    } else {
      await db.insert(schema.admins).values({ email, name, role, passwordHash });
      console.log(`Created ${role} ${email}.`);
    }
  } finally {
    await close();
  }
}
main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
