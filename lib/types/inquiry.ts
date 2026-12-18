// =========================================================
// SHARED TYPES — Inquiries
// =========================================================
// Same pattern as lib/types/product.ts: both backend and
// frontend import from this file, never redefine these
// separately.
// =========================================================

export type InquiryStatus = "new" | "contacted" | "closed";

export type Inquiry = {
  id: string;
  product_id: string;
  name: string;
  phone: string;
  message: string | null;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
};

// What the visitor-facing inquiry form sends. No login required to
// call this — any visitor browsing the site can submit one.
export type CreateInquiryInput = {
  productId: string;
  name: string;
  phone: string;
  message?: string;
};

// What the admin can change — currently only the status
// (New -> Contacted -> Closed). Requires admin login.
export type UpdateInquiryStatusInput = {
  status: InquiryStatus;
};

export type InquiryFilters = {
  status?: InquiryStatus;
  productId?: string;
};