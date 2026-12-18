// =========================================================
// SHARED TYPES — Settings
// =========================================================

export type BusinessSettings = {
  id: string;
  business_name: string | null;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  whatsapp_number: string | null;
  whatsapp_number_updated_at: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  updated_at: string;
};

// Every field optional — the admin may only be changing one thing
// (e.g. just the address), not resubmitting everything at once.
export type UpdateBusinessSettingsInput = Partial<{
  businessName: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  whatsappNumber: string;
  facebookUrl: string;
  instagramUrl: string;
}>;

// Returned specifically when a WhatsApp number change is attempted
// during the cooldown period — carries the exact date the admin can
// next change it, so the frontend can show a clear message rather
// than a generic error.
export type WhatsAppCooldownError = {
  success: false;
  error: string; // e.g. "WhatsApp number can next be changed on 2026-10-17"
  nextAllowedChangeAt: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};