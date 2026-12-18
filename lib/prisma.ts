// PrismaClient — the tool every backend file uses to query the
// database. We create exactly ONE instance here and reuse it
// everywhere else, instead of each file creating its own —
// creating too many instances (especially during Next.js's dev-mode
// hot-reloading) can exhaust the database's connection limit.
import { PrismaClient } from "../app/generated/prisma/client";

// This global trick prevents Next.js's dev server from creating a
// brand new PrismaClient every time it hot-reloads a file — without
// it, each code change while developing could open a new database
// connection that never gets closed.
const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}