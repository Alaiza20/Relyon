// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser
"use server";

// prisma — the shared database connection
import { prisma } from "@/lib/prisma";

// requireAdmin — checks that a real, logged-in admin session exists
import { requireAdmin } from "@/lib/auth/requireAdmin";

// The validation rules for product input
import {
  createProductSchema,
  updateProductSchema,
} from "@/lib/validations/product";

// Generators that automatically create a slug and SKU
import { generateUniqueSlug } from "@/lib/generators/slug";
import { generateUniqueSku } from "@/lib/generators/sku";

// Turns database dates into text, so the returned data matches
// the shared types (see lib/serialize.ts)
import { serializeDates } from "@/lib/serialize";

// Shared types — the contract with the frontend
import type {
  ActionResult,
  CreateProductInput,
  UpdateProductInput,
  Product,
} from "@/lib/types/product";

// =========================================================
// INNER FUNCTIONS — the real logic, no login check here.
// These are exported ONLY so our terminal test script can call
// them directly (a script has no browser, so there's no login
// session for a check to even look at). Nothing else should ever
// call these directly — always use the secure versions below
// instead.
// =========================================================

export async function _createProductInner(
  input: CreateProductInput
): Promise<ActionResult<Product>> {
  const validation = createProductSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  const data = validation.data;

  const category = await prisma.categories.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    return { success: false, error: "Selected category does not exist." };
  }

  const slug = await generateUniqueSlug(data.name);
  const sku = await generateUniqueSku(data.categoryId, category.name);

  const product = await prisma.products.create({
    data: {
      category_id: data.categoryId,
      name: data.name,
      slug,
      sku,
      description: data.description ?? null,
      material: data.material ?? null,
      size: data.size ?? null,
      quality: data.quality ?? null,
      stitching: data.stitching ?? null,
      closure: data.closure ?? null,
      in_stock: data.inStock,
      best_seller: data.bestSeller,
      on_sale: data.onSale,
      sale_percentage: data.onSale ? data.salePercentage : null,
    },
  });

  return { success: true, data: serializeDates(product) as Product };
}

export async function _updateProductInner(
  id: string,
  input: UpdateProductInput
): Promise<ActionResult<Product>> {
  const validation = updateProductSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  const data = validation.data;

  const existing = await prisma.products.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "Product not found." };
  }

  if (data.categoryId) {
    const category = await prisma.categories.findUnique({
      where: { id: data.categoryId },
    });
    if (!category) {
      return { success: false, error: "Selected category does not exist." };
    }
  }

  // Slug is never regenerated on edit — changing a live product's
  // URL would break any existing links to it.

  const finalOnSale = data.onSale ?? existing.on_sale;
  const finalSalePercentage = finalOnSale
    ? data.salePercentage ?? existing.sale_percentage
    : null;

  const product = await prisma.products.update({
    where: { id },
    data: {
      ...(data.categoryId ? { category_id: data.categoryId } : {}),
      ...(data.name ? { name: data.name } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.material !== undefined ? { material: data.material } : {}),
      ...(data.size !== undefined ? { size: data.size } : {}),
      ...(data.quality !== undefined ? { quality: data.quality } : {}),
      ...(data.stitching !== undefined ? { stitching: data.stitching } : {}),
      ...(data.closure !== undefined ? { closure: data.closure } : {}),
      ...(data.inStock !== undefined ? { in_stock: data.inStock } : {}),
      ...(data.bestSeller !== undefined
        ? { best_seller: data.bestSeller }
        : {}),
      on_sale: finalOnSale,
      sale_percentage: finalSalePercentage,
      updated_at: new Date(),
    },
  });

  return { success: true, data: serializeDates(product) as Product };
}

export async function _archiveProductInner(
  id: string
): Promise<ActionResult<Product>> {
  const existing = await prisma.products.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "Product not found." };
  }

  const product = await prisma.products.update({
    where: { id },
    data: {
      is_deleted: true,
      deleted_at: new Date(),
    },
  });

  return { success: true, data: serializeDates(product) as Product };
}

export async function _recoverProductInner(
  id: string
): Promise<ActionResult<Product>> {
  const existing = await prisma.products.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "Product not found." };
  }

  const product = await prisma.products.update({
    where: { id },
    data: {
      is_deleted: false,
      deleted_at: null,
    },
  });

  return { success: true, data: serializeDates(product) as Product };
}

// =========================================================
// SECURE WRAPPERS — these are what the real frontend calls.
// Each one checks for a real admin session FIRST, and only
// then runs the matching inner function above. This is the
// ONLY path used by the actual website, now and forever.
// =========================================================

export async function createProduct(
  input: CreateProductInput
): Promise<ActionResult<Product>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _createProductInner(input);
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput
): Promise<ActionResult<Product>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _updateProductInner(id, input);
}

export async function archiveProduct(
  id: string
): Promise<ActionResult<Product>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _archiveProductInner(id);
}

export async function recoverProduct(
  id: string
): Promise<ActionResult<Product>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _recoverProductInner(id);
}