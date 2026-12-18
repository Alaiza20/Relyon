// =========================================================
// SHARED TYPES — Dashboard
// =========================================================

export type DashboardStats = {
  totalProducts: number; // active (non-deleted) products only
  totalInquiries: number; // all inquiries, every status
  deletedProductsCount: number; // archived products (is_deleted = true)
  // null means "not yet connected" — Monthly Visitors requires the
  // site to be deployed on Vercel with Web Analytics enabled, which
  // has not happened yet. The frontend should display this as
  // something like "Not yet available", never a fake number.
  monthlyVisitors: number | null;
};

// A trimmed-down version of a full Inquiry, carrying only the
// fields the dashboard's "Recent Inquiries" table actually needs —
// avoids sending the full inquiry record (including its message
// text) just to render a short preview list.
export type DashboardInquiryPreview = {
  id: string;
  name: string;
  phone: string;
  productName: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};