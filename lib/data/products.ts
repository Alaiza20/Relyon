// prisma — the shared database connection
import { prisma } from "../prisma";

// The shared type describing what filters the frontend can send
import type { ProductFilters } from "../types/product";

// Fetches a list of products, applying whichever filters are
// provided. Used by BOTH the normal Products page (includeDeleted
// false/omitted) and the Deleted History page (includeDeleted true)
// — same function, different filter value, avoiding duplicate logic.
export async function getProducts(filters: ProductFilters = {}) {
  const { search, categoryId, sort, includeDeleted } = filters;

  const products = await prisma.products.findMany({
    where: {
      // Only show deleted (archived) products if explicitly asked
      // for — this is what separates the normal Products view from
      // the Deleted History view
      is_deleted: includeDeleted ? true : false,

      // Only filter by category if one was actually provided
      ...(categoryId ? { category_id: categoryId } : {}),

      // Search matches against name OR sku, case-insensitive
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { sku: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: {
      created_at: sort === "oldest" ? "asc" : "desc",
    },
    include: {
      product_images: {
        orderBy: { sort_order: "asc" },
      },
    },
  });

  return products;
}

// Fetches a single product by its id — used for the Edit Product
// form, to load the current values into the form fields
export async function getProductById(id: string) {
  return prisma.products.findUnique({
    where: { id },
    include: {
      product_images: {
        orderBy: { sort_order: "asc" },
      },
    },
  });
}

// Fetches all categories — used to populate the category dropdown
// on the Add/Edit Product form
export async function getCategories() {
  return prisma.categories.findMany({
    orderBy: { name: "asc" },
  });
}

// Returns the default specification values for a given category,
// by its id. The frontend calls this the moment the admin selects a
// category on the Add Product form, and pre-fills the 5 spec fields
// with the result — the admin can then edit any of them before saving.
import { getDefaultsForCategory } from "../constants/specificationDefaults";

export async function getSpecificationDefaults(categoryId: string) {
  const category = await prisma.categories.findUnique({
    where: { id: categoryId },
  });

  if (!category) {
    return null;
  }

  return getDefaultsForCategory(category.slug);
}