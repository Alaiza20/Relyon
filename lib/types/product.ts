// =========================================================
// SHARED TYPES — the contract between backend and frontend
// =========================================================
// Both backend Server Actions and frontend components import
// from this file. Neither side should redefine these types
// separately. If a type needs to change, it changes here,
// once, and both sides stay in sync automatically.
// =========================================================

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// -----------------------------------------------------
// PRODUCT TYPES
// -----------------------------------------------------

export type Product = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  // Structured specification fields — same 5 fields for every
  // category, only their default pre-filled values differ (see
  // lib/constants/specificationDefaults.ts). All optional/nullable.
  material: string | null;
  size: string | null;
  quality: string | null;
  stitching: string | null;
  closure: string | null;
  in_stock: boolean;
  best_seller: boolean;
  on_sale: boolean;
  sale_percentage: SalePercentage | null;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SalePercentage = 15 | 20 | 25 | 30 | 40 | 45 | 50 | 55 | 60;

// What the frontend must send to create a new product.
// slug and sku are NOT included — generated automatically.
//
// material/size/quality/stitching/closure: the frontend is expected
// to pre-fill these with the category's defaults (via
// getSpecificationDefaults, documented in BACKEND_API.md) the moment
// a category is selected, then let the admin edit them before
// submitting. The backend does not apply defaults itself — it only
// validates and stores whatever it's given.
export type CreateProductInput = {
  name: string;
  categoryId: string;
  description?: string;
  material?: string;
  size?: string;
  quality?: string;
  stitching?: string;
  closure?: string;
  inStock?: boolean;
  bestSeller?: boolean;
  onSale?: boolean;
  salePercentage?: SalePercentage | null;
};

export type UpdateProductInput = Partial<CreateProductInput>;

export type ProductFilters = {
  search?: string;
  categoryId?: string;
  sort?: "newest" | "oldest";
  includeDeleted?: boolean;
};