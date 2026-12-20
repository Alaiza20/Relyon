// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser. IMPORTANT: every function
// exported from this file becomes a public endpoint, so each one
// MUST check the admin login first.
"use server";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import {
  _getDashboardStatsInner,
  _getRecentInquiriesInner,
  _getDeletedProductsHistoryInner,
} from "@/lib/services/dashboard";
import type { ActionResult, Product } from "@/lib/types/product";
import type {
  DashboardStats,
  DashboardInquiryPreview,
} from "@/lib/types/dashboard";

// =========================================================
// SECURE WRAPPERS — what the real frontend calls. Each checks for
// a real admin session first.
// =========================================================

export async function getDashboardStats(): Promise<
  ActionResult<DashboardStats>
> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _getDashboardStatsInner();
}

export async function getRecentInquiries(
  limit?: number
): Promise<ActionResult<DashboardInquiryPreview[]>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _getRecentInquiriesInner(limit);
}

export async function getDeletedProductsHistory(): Promise<
  ActionResult<Product[]>
> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _getDeletedProductsHistoryInner();
}
