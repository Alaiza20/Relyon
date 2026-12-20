// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser. IMPORTANT: every function
// exported from this file becomes a public endpoint, so each one
// MUST check the admin login first.
"use server";

// requireAdmin — checks that a real, logged-in admin session exists
import { requireAdmin } from "@/lib/auth/requireAdmin";

// The real logic lives in a plain (non-"use server") file, so it is
// never exposed to the browser on its own.
import {
  _createProductInner,
  _updateProductInner,
  _archiveProductInner,
  _recoverProductInner,
} from "@/lib/services/products";

// Shared types — the contract with the frontend
import type {
  ActionResult,
  CreateProductInput,
  UpdateProductInput,
  Product,
} from "@/lib/types/product";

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