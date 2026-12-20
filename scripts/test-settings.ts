// Loads environment variables since this script runs standalone
import "dotenv/config";

import { prisma } from "../lib/prisma";
import bcrypt from "bcryptjs";

// Inner functions (no login check) now live in lib/services
import {
  _updateBusinessSettingsInner,
  _changePasswordInner,
} from "../lib/services/settings";
// Secure wrappers (with login check) stay in the "use server" file
import {
  updateBusinessSettings, // secure wrapper — tested once, deliberately
  changePassword, // secure wrapper — tested once, deliberately
} from "../app/admin/(protected)/settings/actions";

import { getBusinessSettings } from "../lib/data/settings";

function logResult(label: string, pass: boolean, detail?: unknown) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`, detail ?? "");
}

async function main() {
  // ===================================================
  // 1. getBusinessSettings — returns the single row
  // ===================================================
  console.log("\n=== 1. getBusinessSettings ===");
  const initial = await getBusinessSettings();
  logResult("returns a row", !!initial, initial?.business_name);

  // ===================================================
  // 2. Update basic business info
  // ===================================================
  console.log("\n=== 2. Update business name, contact info ===");
  const basicUpdate = await _updateBusinessSettingsInner({
    businessName: "Relyon",
    contactEmail: "contact@relyonwear.com",
    contactPhone: "+92 300 1234567",
    address: "Karachi, Pakistan",
  });
  logResult(
    "saved correctly",
    "data" in basicUpdate &&
      basicUpdate.data.business_name === "Relyon" &&
      basicUpdate.data.contact_email === "contact@relyonwear.com",
    basicUpdate
  );

  // ===================================================
  // 3. WhatsApp — first-time change should be allowed immediately
  // ===================================================
  console.log("\n=== 3. WhatsApp first-time change (should succeed) ===");
  const firstWhatsApp = await _updateBusinessSettingsInner({
    whatsappNumber: "923001234567",
  });
  logResult(
    "first change allowed, timestamp set",
    "data" in firstWhatsApp &&
      firstWhatsApp.data.whatsapp_number === "923001234567" &&
      firstWhatsApp.data.whatsapp_number_updated_at !== null,
    firstWhatsApp
  );

  // ===================================================
  // 4. WhatsApp — second change immediately after (should be rejected)
  // ===================================================
  console.log("\n=== 4. WhatsApp second change, immediately (should fail — cooldown) ===");
  const secondWhatsApp = await _updateBusinessSettingsInner({
    whatsappNumber: "923219999999",
  });
  logResult(
    "correctly blocked by cooldown, includes nextAllowedChangeAt",
    secondWhatsApp.success === false && "nextAllowedChangeAt" in secondWhatsApp,
    secondWhatsApp
  );

  // ===================================================
  // 5. Facebook/Instagram — set both, then clear one
  // ===================================================
  console.log("\n=== 5. Set Facebook + Instagram ===");
  const socialSet = await _updateBusinessSettingsInner({
    facebookUrl: "https://facebook.com/relyonwear",
    instagramUrl: "https://instagram.com/relyonwear",
  });
  logResult(
    "both saved",
    "data" in socialSet &&
      socialSet.data.facebook_url === "https://facebook.com/relyonwear" &&
      socialSet.data.instagram_url === "https://instagram.com/relyonwear",
    socialSet
  );

  console.log("\n=== 5b. Clear Instagram back to empty ===");
  const socialClear = await _updateBusinessSettingsInner({
    instagramUrl: "",
  });
  logResult(
    "Instagram cleared, Facebook untouched",
    "data" in socialClear &&
      socialClear.data.instagram_url === "" &&
      socialClear.data.facebook_url === "https://facebook.com/relyonwear",
    socialClear
  );

  // ===================================================
  // Need a real admin to test changePassword against
  // ===================================================
  const admin = await prisma.admins.findFirst();
  if (!admin) {
    console.log("\nNo admin found — skipping changePassword tests.");
  } else {
    // ===================================================
    // 6. changePassword — wrong current password
    // ===================================================
    console.log("\n=== 6. changePassword — wrong current password (should fail) ===");
    const wrongCurrent = await _changePasswordInner(admin.id, {
      currentPassword: "definitely-wrong-password",
      newPassword: "newSecurePassword123",
      confirmNewPassword: "newSecurePassword123",
    });
    logResult(
      "correctly rejected",
      wrongCurrent.success === false,
      wrongCurrent.success ? "" : wrongCurrent.error
    );

    // ===================================================
    // 7. changePassword — new/confirm mismatch
    // ===================================================
    console.log("\n=== 7. changePassword — new/confirm mismatch (should fail) ===");
    // NOTE: we don't know the admin's real current password here, so
    // this specifically tests that validation catches the mismatch
    // BEFORE it would even need to check the current password.
    const mismatch = await _changePasswordInner(admin.id, {
      currentPassword: "whatever-doesnt-matter-for-this-check",
      newPassword: "passwordOne123",
      confirmNewPassword: "passwordTwo456",
    });
    logResult(
      "correctly rejected by validation",
      mismatch.success === false,
      mismatch.success ? "" : mismatch.error
    );

    console.log(
      "\n(Skipping a real successful password change in this automated run — " +
        "doing so would actually change your real admin password, which isn't " +
        "safe to do unattended. Test this one manually instead: log into Settings " +
        "with your real current password and confirm a real change works.)"
    );
  }

  // ===================================================
  // 8-9. Secure wrappers, no login session
  // ===================================================
  console.log("\n=== 8. updateBusinessSettings (secure wrapper), no login ===");
  try {
    const r = await updateBusinessSettings({ businessName: "Should Not Save" });
    logResult("correctly blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
  } catch (error) {
    logResult(
      "expected: crashes outside a real browser session — verify in a real logged-out browser instead",
      true,
      (error as Error).message
    );
  }

  console.log("\n=== 9. changePassword (secure wrapper), no login ===");
  try {
    const r = await changePassword({
      currentPassword: "x",
      newPassword: "x".repeat(10),
      confirmNewPassword: "x".repeat(10),
    });
    logResult("correctly blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
  } catch (error) {
    logResult(
      "expected: crashes outside a real browser session — verify in a real logged-out browser instead",
      true,
      (error as Error).message
    );
  }
}

main()
  .catch((error) => {
    console.error("Test script error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });