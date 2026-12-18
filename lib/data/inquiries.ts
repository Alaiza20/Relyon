// prisma — the shared database connection
import { prisma } from "../prisma";

// The shared type describing what filters the frontend can send
import type { InquiryFilters } from "../types/inquiry";

// Fetches a list of inquiries, newest first, optionally filtered by
// status (New/Contacted/Closed) and/or by product.
export async function getInquiries(filters: InquiryFilters = {}) {
  const { status, productId } = filters;

  return prisma.inquiries.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(productId ? { product_id: productId } : {}),
    },
    orderBy: {
      created_at: "desc",
    },
    include: {
      products: {
        select: { name: true, sku: true },
      },
    },
  });
}

// Fetches a single inquiry by its id — used for an inquiry detail
// view if one is ever built
export async function getInquiryById(id: string) {
  return prisma.inquiries.findUnique({
    where: { id },
    include: {
      products: {
        select: { name: true, sku: true },
      },
    },
  });
}