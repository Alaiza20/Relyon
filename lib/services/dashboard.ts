// =========================================================
// DASHBOARD SERVICE — the real logic behind the dashboard numbers.
//
// No "use server" here on purpose: these functions have no login
// check, so they must never be public endpoints. Only our own code
// calls them — the secure wrappers in
// app/admin/(protected)/dashboard/actions.ts (after requireAdmin())
// and the terminal test scripts.
// =========================================================
import { prisma } from "@/lib/prisma";
import { getProducts } from "@/lib/data/products";
import { serializeDates } from "@/lib/serialize";
import type { ActionResult, Product } from "@/lib/types/product";
import type {
  DashboardStats,
  DashboardInquiryPreview,
} from "@/lib/types/dashboard";

// =========================================================
// INNER FUNCTIONS — real logic, no auth check. Callers are
// responsible for checking the admin login first.
// =========================================================

export async function _getDashboardStatsInner(): Promise<
  ActionResult<DashboardStats>
> {
  // Counts run directly at the database level (Prisma .count()),
  // never by fetching full tables and counting in JavaScript — this
  // stays fast regardless of how many products/inquiries exist.
  const [totalProducts, totalInquiries, deletedProductsCount] =
    await Promise.all([
      prisma.products.count({ where: { is_deleted: false } }),
      prisma.inquiries.count(),
      prisma.products.count({ where: { is_deleted: true } }),
    ]);

  return {
    success: true,
    data: {
      totalProducts,
      totalInquiries,
      deletedProductsCount,
      // Not yet connected — see note in lib/types/dashboard.ts
      monthlyVisitors: null,
    },
  };
}

export async function _getRecentInquiriesInner(
  limit: number = 5
): Promise<ActionResult<DashboardInquiryPreview[]>> {
  const inquiries = await prisma.inquiries.findMany({
    orderBy: { created_at: "desc" },
    take: limit,
    include: {
      products: {
        select: { name: true },
      },
    },
  });

  const preview: DashboardInquiryPreview[] = inquiries.map((inquiry) => ({
    id: inquiry.id,
    name: inquiry.name,
    phone: inquiry.phone,
    productName: inquiry.products.name,
    status: inquiry.status,
    created_at: inquiry.created_at.toISOString(),
  }));

  return { success: true, data: preview };
}

export async function _getDeletedProductsHistoryInner(): Promise<
  ActionResult<Product[]>
> {
  const deletedProducts = await getProducts({ includeDeleted: true });
  return { success: true, data: deletedProducts.map((p) => serializeDates(p)) as Product[] };
}

