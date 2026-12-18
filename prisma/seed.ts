// PrismaClient — lets this script talk to our Supabase database
// directly from the terminal, the same way our app's code will
import { PrismaClient } from "../app/generated/prisma/client";
import "dotenv/config";
// bcryptjs — used to hash the password before saving it, so the
// real, readable password is never stored in the database
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// This is the actual admin account being created.
// CHANGE these two values to your own email and a password you choose
// before running this script.
const ADMIN_EMAIL = "alaizatech@gmail.com";
const ADMIN_PASSWORD = "03006147551alaiza";

async function main() {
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