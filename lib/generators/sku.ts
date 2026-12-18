// prisma — used to count existing products in a category, so we
// know what number to assign next, and to confirm the generated SKU
// isn't already taken
import { prisma } from "../prisma";

function getCategoryPrefix(categoryName: string): string {
  const name = categoryName.toLowerCase();
  if (name.includes("glove")) return "GLV";
  if (name.includes("jacket")) return "JKT";
  return categoryName.replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase();
}

export async function generateUniqueSku(
  categoryId: string,
  categoryName: string
): Promise<string> {
  const prefix = getCategoryPrefix(categoryName);

  const existingCount = await prisma.products.count({
    where: { category_id: categoryId },
  });

  let nextNumber = existingCount + 1;
  let candidate = `REL-${prefix}-${String(nextNumber).padStart(3, "0")}`;

  while (await prisma.products.findUnique({ where: { sku: candidate } })) {
    nextNumber++;
    candidate = `REL-${prefix}-${String(nextNumber).padStart(3, "0")}`;
  }

  return candidate;
}