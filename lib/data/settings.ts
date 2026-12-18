// prisma — the shared database connection
import { prisma } from "../prisma";

// Returns the single business_settings row. There is always exactly
// one row (created by the migration, never deleted), so this never
// needs a filter or an id — just "give me the one row that exists."
//
// This is the ONE function every part of the site should call to
// display business name, logo, contact info, WhatsApp number, or
// social links — never hardcode these values separately anywhere.
export async function getBusinessSettings() {
  return prisma.business_settings.findFirst();
}