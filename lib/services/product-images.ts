// =========================================================
// PRODUCT IMAGES SERVICE — the real logic for uploading images to
// Cloudinary and deleting them.
//
// No "use server" here on purpose: these functions have no login
// check, so they must never be public endpoints. Only our own code
// calls them — the secure wrappers in
// app/admin/(protected)/products/image-actions.ts (after
// requireAdmin()) and the terminal test scripts.
// =========================================================

import { prisma } from "@/lib/prisma";
import { getCloudinary } from "@/lib/cloudinary";
import { processImage } from "@/lib/images/processImage";
import {
  CLOUDINARY_FOLDER,
  MAX_IMAGES_PER_PRODUCT,
} from "@/lib/constants/images";
import type { UploadApiResponse } from "cloudinary";
import type { ActionResult } from "@/lib/types/product";
import type { ProductImage } from "@/lib/types/image";

const STORAGE_UNAVAILABLE =
  "Image storage is unavailable right now (it may be full). Please contact your developer.";

// Turns a database row into the shared ProductImage shape
// (the database gives dates as Date objects; the shared type uses text)
function toProductImage(row: {
  id: string;
  product_id: string;
  url: string;
  public_id: string | null;
  sort_order: number;
  created_at: Date;
}): ProductImage {
  return {
    id: row.id,
    product_id: row.product_id,
    url: row.url,
    public_id: row.public_id,
    sort_order: row.sort_order,
    created_at: row.created_at.toISOString(),
  };
}

// Sends an image (already checked and shrunk) to Cloudinary
function uploadBuffer(buffer: Buffer): Promise<UploadApiResponse> {
  const cloudinary = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: CLOUDINARY_FOLDER, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary returned no result."));
          return;
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

// =========================================================
// INNER FUNCTIONS — the real logic, no login check. Callers are
// responsible for checking the admin login first.
// =========================================================

export async function _uploadProductImageInner(
  productId: string,
  fileBuffer: Buffer
): Promise<ActionResult<ProductImage>> {
  // 1. The product must exist and not be archived
  const product = await prisma.products.findUnique({ where: { id: productId } });
  if (!product) {
    return { success: false, error: "Product not found." };
  }
  if (product.is_deleted) {
    return { success: false, error: "Cannot add images to an archived product." };
  }

  // 2. Enforce the per-product image limit
  const existingCount = await prisma.product_images.count({
    where: { product_id: productId },
  });
  if (existingCount >= MAX_IMAGES_PER_PRODUCT) {
    return {
      success: false,
      error: `Maximum ${MAX_IMAGES_PER_PRODUCT} images per product. Delete one first.`,
    };
  }

  // 3. Check and clean up the image itself (real type, size, shrink)
  const processed = await processImage(fileBuffer);
  if (!processed.success) {
    return { success: false, error: processed.error };
  }

  // 4. Upload to Cloudinary
  let uploaded: UploadApiResponse;
  try {
    uploaded = await uploadBuffer(processed.buffer);
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    return { success: false, error: STORAGE_UNAVAILABLE };
  }

  // 5. Save the link in our database. sort_order is "last used + 1",
  // not the count, so deleting an image in the middle never causes
  // two images to share the same position.
  try {
    const last = await prisma.product_images.aggregate({
      where: { product_id: productId },
      _max: { sort_order: true },
    });
    const nextOrder = (last._max.sort_order ?? -1) + 1;

    const row = await prisma.product_images.create({
      data: {
        product_id: productId,
        url: uploaded.secure_url,
        public_id: uploaded.public_id,
        sort_order: nextOrder,
      },
    });
    return { success: true, data: toProductImage(row) };
  } catch (error) {
    console.error("Saving image row failed:", error);
    // The file is already in Cloudinary but we couldn't record it.
    // Remove it again so no orphan file is left using up storage.
    try {
      await getCloudinary().uploader.destroy(uploaded.public_id);
    } catch {
      // nothing more we can do; the purge script can clean up later
    }
    return { success: false, error: "Could not save the image. Please try again." };
  }
}

export async function _deleteProductImageInner(
  imageId: string
): Promise<ActionResult<{ message: string }>> {
  const image = await prisma.product_images.findUnique({ where: { id: imageId } });
  if (!image) {
    return { success: false, error: "Image not found." };
  }

  // Remove the file from Cloudinary FIRST. If that fails we stop and
  // keep the database row, so the admin can simply try again and
  // nothing is left half-deleted.
  if (image.public_id) {
    try {
      // Cloudinary answers "ok" or "not found". Both mean the file is
      // gone now, so either is fine to continue from.
      await getCloudinary().uploader.destroy(image.public_id);
    } catch (error) {
      console.error("Cloudinary delete failed:", error);
      return {
        success: false,
        error: "Could not remove the image from storage. Nothing was deleted. Please try again.",
      };
    }
  }

  await prisma.product_images.delete({ where: { id: imageId } });
  return { success: true, data: { message: "Image deleted." } };
}
