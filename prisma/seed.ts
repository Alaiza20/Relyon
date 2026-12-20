// PrismaClient — lets this script talk to our Supabase database
// directly from the terminal, the same way our app's code will
import { PrismaClient } from "../app/generated/prisma/client";
import "dotenv/config";
// bcryptjs — used to hash the password before saving it, so the
// real, readable password is never stored in the database
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
async function main() {
  // Read the first admin's login from .env, so no real credentials
  // are ever written in the code (this file is public on GitHub).
  const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL;
  const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;

  // Stop safely if they are missing, instead of creating a broken admin.
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error(
      "ERROR: Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env first. Stopping, no changes made."
    );
    return;
  }

  // Turn the plain-text password into a secure hash.
  // "12" is the hashing strength — higher is more secure but slower;
  // 12 is a common, safe default.
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Insert the new admin row into the "admins" table
  const admin = await prisma.admins.create({
    data: {
      email: ADMIN_EMAIL,
      password_hash: passwordHash,
      role: "admin",
    },
  });

  // Print a confirmation in the terminal once it's done
  console.log("Admin account created successfully:");
  console.log("Email:", admin.email);
}

// Run the function above, and make sure the database connection
// closes properly afterward, whether it succeeds or fails
main()
  .catch((error) => {
    console.error("Error creating admin account:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });