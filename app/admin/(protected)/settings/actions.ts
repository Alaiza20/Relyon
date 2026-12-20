// "use server" tells Next.js these functions run only on the
// server, never in the visitor's browser. IMPORTANT: every function
// exported from this file becomes a public endpoint, so each one
// MUST check the admin login first.
"use server";

// requireAdmin — checks that a real, logged-in admin session exists
import { requireAdmin } from "@/lib/auth/requireAdmin";

// The real logic lives in a plain (non-"use server") file, so it is
// never exposed to the browser on its own.
import {
  _updateBusinessSettingsInner,
  _changePasswordInner,
} from "@/lib/services/settings";

import type { ActionResult } from "@/lib/types/product";

// Shared types — the contract with the frontend
import type {
  UpdateBusinessSettingsInput,
  ChangePasswordInput,
  BusinessSettings,
  WhatsAppCooldownError,
} from "@/lib/types/settings";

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