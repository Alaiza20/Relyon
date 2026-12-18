// prisma — the shared database connection, used here to check
// whether a generated slug is already taken by another product
import { prisma } from "../prisma";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = slugify(name);
  let candidate = baseSlug;
  let counter = 2;

  while (await prisma.products.findUnique({ where: { slug: candidate } })) {
    candidate = `${baseSlug}-${counter}`;
    counter++;
  }

  return candidate;
}