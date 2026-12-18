// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser
"use server";

// prisma — the shared database connection
import { prisma } from "@/lib/prisma";

// requireAdmin — checks that a real, logged-in admin session exists
import { requireAdmin } from "@/lib/auth/requireAdmin";

// Validation rules for inquiry input
import {
  createInquirySchema,
  updateInquiryStatusSchema,
} from "@/lib/validations/inquiry";

// Turns database dates into text, so the returned data matches
// the shared types (see lib/serialize.ts)
import { serializeDates } from "@/lib/serialize";
import type { ActionResult } from "@/lib/types/product";
// Shared types — the contract with the frontend
import type {
  
  CreateInquiryInput,
  UpdateInquiryStatusInput,
  Inquiry,
} from "@/lib/types/inquiry";

// =========================================================
// CREATE — no login check at all.
// This is called by the public inquiry form on the visitor-facing
// product page. There are no visitor accounts anywhere in this
// project, so there is nothing to check a login against — any
// visitor browsing the site can submit an inquiry freely. This
// matches the database's own rule (RLS allows public INSERT-only
// on this table).
// =========================================================

export async function createInquiry(
  input: CreateInquiryInput
): Promise<ActionResult<Inquiry>> {
  const validation = createInquirySchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  const data = validation.data;

  const product = await prisma.products.findUnique({
    where: { id: data.productId },
  });
  if (!product) {
    return { success: false, error: "Selected product does not exist." };
  }

  const inquiry = await prisma.inquiries.create({
    data: {
      product_id: data.productId,
      name: data.name,
      phone: data.phone,
      message: data.message ?? null,
      status: "new",
    },
  });

  return { success: true, data: serializeDates(inquiry) as Inquiry };
}

// =========================================================
// UPDATE STATUS — admin login required.
// Only the admin should be able to move an inquiry between
// New / Contacted / Closed.
// =========================================================

export async function _updateInquiryStatusInner(
  id: string,
  input: UpdateInquiryStatusInput
): Promise<ActionResult<Inquiry>> {
  const validation = updateInquiryStatusSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const existing = await prisma.inquiries.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "Inquiry not found." };
  }

  const inquiry = await prisma.inquiries.update({
    where: { id },
    data: {
      status: validation.data.status,
      updated_at: new Date(),
    },
  });

  return { success: true, data: serializeDates(inquiry) as Inquiry };
}

export async function updateInquiryStatus(
  id: string,
  input: UpdateInquiryStatusInput
): Promise<ActionResult<Inquiry>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _updateInquiryStatusInner(id, input);
}