// =========================================================
// INQUIRIES SERVICE — the real logic for admin inquiry changes.
//
// No "use server" here on purpose: these functions have no login
// check, so they must never be public endpoints. Only our own code
// calls them — the secure wrapper in
// app/admin/(protected)/inquiries/actions.ts (after requireAdmin())
// and the terminal test scripts.
// =========================================================

// prisma — the shared database connection
import { prisma } from "@/lib/prisma";

// Validation rules for inquiry input
import { updateInquiryStatusSchema } from "@/lib/validations/inquiry";

// Turns database dates into text, so the returned data matches
// the shared types (see lib/serialize.ts)
import { serializeDates } from "@/lib/serialize";
import type { ActionResult } from "@/lib/types/product";
import type { UpdateInquiryStatusInput, Inquiry } from "@/lib/types/inquiry";

// =========================================================
// INNER FUNCTION — real logic, no auth check. Callers are
// responsible for checking the admin login first.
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
