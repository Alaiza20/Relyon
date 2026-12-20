// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser. IMPORTANT: every function
// exported from this file becomes a public endpoint, so each one
// MUST check the admin login first.
"use server";

import { requireAdmin } from "@/lib/auth/requireAdmin";

// The real logic lives in a plain (non-"use server") file, so it is
// never exposed to the browser on its own.
import {
  _uploadProductImageInner,
  _deleteProductImageInner,
} from "@/lib/services/product-images";

import { MAX_UPLOAD_BYTES } from "@/lib/constants/images";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types/product";
import type { ProductImage } from "@/lib/types/image";

// =========================================================
// SECURE WRAPPERS — what the real frontend calls. Admin login
// required for both.
// =========================================================

// The file must be sent as FormData under the field name "file"
export async function uploadProductImage(
  productId: string,
  formData: FormData
): Promise<ActionResult<ProductImage>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "No image file was provided." };
  }
  // Early size check, before loading the whole file into memory
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      success: false,
      error: `Image is too large. Maximum size is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`,
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await _uploadProductImageInner(productId, buffer);

  if (result.success) {
    try {
      revalidatePath("/", "layout"); // refresh cached pages so the new image shows
    } catch {
      // never let a cache refresh problem turn a successful upload into an error
    }
  }
  return result;
}

export async function deleteProductImage(
  imageId: string
): Promise<ActionResult<{ message: string }>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }

  const result = await _deleteProductImageInner(imageId);

  if (result.success) {
    try {
      revalidatePath("/", "layout");
    } catch {
      // see note above
    }
  }
  return result;
}