// Loads environment variables (DATABASE_URL, etc.) since this
// script runs standalone, outside the normal Next.js app
import "dotenv/config";

import * as readline from "readline";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// =========================================================
// Fail safely if the required database connection is missing,
// rather than attempting any kind of fallback.
// =========================================================
if (!process.env.DATABASE_URL) {
  console.error(
    "ERROR: DATABASE_URL is not set. Make sure your .env file exists and is loaded. Stopping — no changes made."
  );
  process.exit(1);
}

// =========================================================
// Optional extra safety net: if AUTHORIZED_ADMIN_EMAIL is set in
// .env, the script will refuse to reset any account except that
// exact email — even if other admin rows somehow existed. If this
// variable isn't set, the script falls back to simply looking the
// email up in the admins table, same as normal login does.
// =========================================================
const AUTHORIZED_ADMIN_EMAIL = process.env.AUTHORIZED_ADMIN_EMAIL;

// =========================================================
// Small helper: asks a plain, visible question in the terminal
// and returns what the user typed.
// =========================================================
function askVisible(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// =========================================================
// Small helper: asks a question but masks what's typed, showing
// "*" instead of the real characters, so the password is never
// visible on screen. Built using only Node's built-in readline —
// no extra package needed.
// =========================================================
function askMasked(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    // @ts-expect-error — _writeToOutput is an internal readline
    // method, not officially part of its public types, but this is
    // a long-standing, widely used trick for masking terminal input
    rl._writeToOutput = function (stringToWrite: string) {
      // Only mask what the user is actively typing, not the
      // question text itself or the newline at the end
      if (
        stringToWrite.charCodeAt(0) === 13 ||
        stringToWrite.includes("\n")
      ) {
        rl.output.write(stringToWrite);
      } else {
        rl.output.write("*");
      }
    };

    rl.question(question, (answer) => {
      rl.close();
      console.log(""); // moves to a new line after the masked input
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log("=== Relyon Admin Password Reset ===");
  console.log(
    "This updates the real production admin password directly in the database.\n"
  );

  const email = await askVisible("Admin email: ");

  if (!email) {
    console.log("No email entered. Stopping — no changes made.");
    return;
  }

  // If an allowlisted email is configured, enforce it strictly —
  // refuses to touch any account except this exact one, regardless
  // of what's in the database.
  if (AUTHORIZED_ADMIN_EMAIL && email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
    console.log(
      `ERROR: "${email}" does not match the authorized admin email on file. Stopping — no changes made.`
    );
    return;
  }

  const admin = await prisma.admins.findUnique({ where: { email } });

  if (!admin) {
    console.log(`ERROR: No admin account found with email "${email}". Stopping — no changes made.`);
    return;
  }

  if (admin.role !== "admin") {
    console.log(
      `ERROR: The account with email "${email}" does not have the admin role. Stopping — no changes made.`
    );
    return;
  }

  const newPassword = await askMasked("New password (min 8 characters): ");

  if (!newPassword || newPassword.length < 8) {
    console.log("ERROR: Password must be at least 8 characters. Stopping — no changes made.");
    return;
  }

  const confirmPassword = await askMasked("Confirm new password: ");

  if (newPassword !== confirmPassword) {
    console.log("ERROR: Passwords do not match. Stopping — no changes made.");
    return;
  }

  // Same hashing approach (bcrypt, 12 salt rounds) used everywhere
  // else in this project (auth.ts, prisma/seed.ts) — never a second,
  // separate password system.
  const newHash = await bcrypt.hash(newPassword, 12);

  await prisma.admins.update({
    where: { id: admin.id },
    data: {
      password_hash: newHash,
      updated_at: new Date(),
    },
  });

  // Never print or log the actual password anywhere, at any point.
  console.log(`\nSuccess: password updated for ${email}.`);
}

main()
  .catch((error) => {
    console.error("Reset script error:", error.message ?? error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });