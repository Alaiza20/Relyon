// =========================================================
// SHARED TYPES — Product images
// =========================================================
// ActionResult<T> (the success/error wrapper used by every action)
// is defined in lib/types/product.ts — import it from there.

export type ProductImage = {
  id: string;
  product_id: string;
  url: string; // the https link to show the image
  public_id: string | null; // Cloudinary's internal name for the file; frontend never needs it
  sort_order: number; // lowest number = the main image
  created_at: string;
};