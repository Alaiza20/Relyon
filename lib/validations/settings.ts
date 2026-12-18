// zod — validates incoming data before it ever touches the database
import { z } from "zod";

export const updateBusinessSettingsSchema = z.object({
  businessName: z.string().trim().min(1).optional(),
  logoUrl: z.string().trim().url("Invalid logo URL.").optional(),
  contactEmail: z.string().trim().email("Invalid email address.").optional(),
  contactPhone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  whatsappNumber: z.string().trim().optional(),
  // Facebook/Instagram are genuinely optional with no restriction
  // beyond "must be a valid URL if provided at all" — an empty
  // string is allowed, meaning "no link set".
  facebookUrl: z
    .union([z.string().trim().url("Invalid Facebook URL."), z.literal("")])
    .optional(),
  instagramUrl: z
    .union([z.string().trim().url("Invalid Instagram URL."), z.literal("")])
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmNewPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmNewPassword"],
  });