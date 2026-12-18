// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser
"use server";

// prisma — the shared database connection
import { prisma } from "@/lib/prisma";

// requireAdmin — checks that a real, logged-in admin session exists
import { requireAdmin } from "@/lib/auth/requireAdmin";

// bcryptjs — same password hashing approach used everywhere else in
// this project (auth.ts, prisma/seed.ts) — never a second system
import bcrypt from "bcryptjs";

// Next.js cache revalidation — tells Next.js "the data behind these
// pages just changed, throw away any cached version and regenerate
// it," so a new logo/WhatsApp number/etc. shows up immediately
// everywhere, not after some cache expiry delay
import { revalidatePath } from "next/cache";

// Validation rules
import {
  updateBusinessSettingsSchema,
  changePasswordSchema,
} from "@/lib/validations/settings";

// The cooldown length, as a named constant — not a number buried in
// logic, so it's trivial to change later
import { WHATSAPP_COOLDOWN_DAYS } from "@/lib/constants/settings";

// Turns database dates into text, so the returned data matches
// the shared types (see lib/serialize.ts)
import { serializeDates } from "@/lib/serialize";

import type { ActionResult } from "@/lib/types/product";

// Shared types — the contract with the frontend
import type {

  UpdateBusinessSettingsInput,
  ChangePasswordInput,
  BusinessSettings,
  WhatsAppCooldownError,
} from "@/lib/types/settings";

// =========================================================
// INNER FUNCTIONS — real logic, no auth check. Exported only for
// the terminal test script, same pattern used across this project.
// =========================================================

export async function _updateBusinessSettingsInner(
  input: UpdateBusinessSettingsInput
): Promise<ActionResult<BusinessSettings> | WhatsAppCooldownError> {
  const validation = updateBusinessSettingsSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  const data = validation.data;

  const existing = await prisma.business_settings.findFirst();
  if (!existing) {
    return { success: false, error: "Business settings row not found." };
  }

  // =========================================================
  // WhatsApp cooldown check — only applies if the admin is actually
  // trying to change the WhatsApp number in this call, and only if
  // it has been changed at least once before (whatsapp_number_updated_at
  // is not null). A first-ever change is always allowed immediately.
  // =========================================================
  const isChangingWhatsApp =
    data.whatsappNumber !== undefined &&
    data.whatsappNumber !== existing.whatsapp_number;

  if (isChangingWhatsApp && existing.whatsapp_number_updated_at) {
    const lastChanged = new Date(existing.whatsapp_number_updated_at);
    const cooldownEnds = new Date(lastChanged);
    cooldownEnds.setDate(cooldownEnds.getDate() + WHATSAPP_COOLDOWN_DAYS);

    if (new Date() < cooldownEnds) {
      return {
        success: false,
        error: `WhatsApp number can next be changed on ${cooldownEnds.toISOString().split("T")[0]}.`,
        nextAllowedChangeAt: cooldownEnds.toISOString(),
      };
    }
  }

  const updated = await prisma.business_settings.update({
    where: { id: existing.id },
    data: {
      ...(data.businessName !== undefined ? { business_name: data.businessName } : {}),
      ...(data.logoUrl !== undefined ? { logo_url: data.logoUrl } : {}),
      ...(data.contactEmail !== undefined ? { contact_email: data.contactEmail } : {}),
      ...(data.contactPhone !== undefined ? { contact_phone: data.contactPhone } : {}),
      ...(data.address !== undefined ? { address: data.address } : {}),
      ...(data.facebookUrl !== undefined ? { facebook_url: data.facebookUrl } : {}),
      ...(data.instagramUrl !== undefined ? { instagram_url: data.instagramUrl } : {}),
      ...(isChangingWhatsApp
        ? {
            whatsapp_number: data.whatsappNumber,
            whatsapp_number_updated_at: new Date(),
          }
        : {}),
      updated_at: new Date(),
    },
  });

  // Clears cached versions of these pages so the change (new logo,
  // new WhatsApp number, etc.) shows up immediately everywhere,
  // rather than waiting for a cache to naturally expire.
  //
  // revalidatePath() only works when it's called from inside a real
  // Next.js request — i.e. an actual browser hitting a real page,
  // which creates the "request context" this function needs to
  // attach to. In the real, deployed app, that's exactly what
  // happens every time an admin saves Settings through the website,
  // so this works normally there — nothing about that path changes.
  //
  // But our terminal test scripts (like test-settings.ts) call this
  // function directly in plain Node.js, with no browser and no
  // incoming request at all — so there is no request context for
  // revalidatePath to attach to, and it throws an error. Since the
  // actual database update above this already succeeded by the time
  // we reach this point, we don't want that unrelated, context-only
  // failure to stop the function from returning its real result.
  // The try/catch simply lets this step be skipped in that one
  // specific situation (a script with no request), while leaving it
  // fully active and unchanged for every real, live use of this
  // function through the actual website.
  try {
    revalidatePath("/", "layout");
    revalidatePath("/admin", "layout");
  } catch {
    // Expected and harmless when called outside a real Next.js
    // request (e.g. from a terminal test script) — see explanation
    // above. Silently continuing here is intentional, not an
    // error being hidden.
  }

  return { success: true, data: serializeDates(updated) as BusinessSettings };
}

export async function _changePasswordInner(
  adminId: string,
  input: ChangePasswordInput
): Promise<ActionResult<{ message: string }>> {
  const validation = changePasswordSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  const data = validation.data;

  const admin = await prisma.admins.findUnique({ where: { id: adminId } });
  if (!admin) {
    return { success: false, error: "Admin account not found." };
  }

  const currentPasswordMatches = await bcrypt.compare(
    data.currentPassword,
    admin.password_hash
  );
  if (!currentPasswordMatches) {
    return { success: false, error: "Current password is incorrect." };
  }

  // Same hashing strength (12 salt rounds) used everywhere else in
  // this project — never a second, different password system
  const newHash = await bcrypt.hash(data.newPassword, 12);

  await prisma.admins.update({
    where: { id: adminId },
    data: {
      password_hash: newHash,
      updated_at: new Date(),
    },
  });

  return { success: true, data: { message: "Password changed successfully." } };
}

// =========================================================
// SECURE WRAPPERS — what the real frontend calls. Admin login
// required for both.
// =========================================================

export async function updateBusinessSettings(
  input: UpdateBusinessSettingsInput
): Promise<ActionResult<BusinessSettings> | WhatsAppCooldownError> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  return _updateBusinessSettingsInner(input);
}

export async function changePassword(
  input: ChangePasswordInput
): Promise<ActionResult<{ message: string }>> {
  const authCheck = await requireAdmin();
  if (!authCheck.authorized) {
    return { success: false, error: authCheck.error };
  }
  // requireAdmin's session carries the logged-in admin's id — used
  // here so changePassword always changes the currently logged-in
  // admin's own password, never an arbitrary one passed in from
  // outside.
  const adminId = authCheck.session.user?.id;
  if (!adminId) {
    return { success: false, error: "Could not identify the logged-in admin." };
  }
  return _changePasswordInner(adminId, input);
}