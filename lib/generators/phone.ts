// Cleans up a typed-in phone number into the plain digit-only format
// wa.me links require (e.g. "923001234567", no spaces, dashes,
// parentheses, or a leading +).
//
// This exists because customers will type their phone number
// inconsistently on the inquiry form — "+92 300 1234567",
// "0300-1234567", "(0300) 1234567", etc. — and a wa.me link only
// works reliably with digits only, no symbols.
//
// NOTE: this does basic cleanup only (strips non-digit characters).
// It does not validate that the number is a real, reachable phone
// number, or correct a missing country code — that would require
// asking the customer which country they're in, which the inquiry
// form does not currently collect.
export function normalizeForWhatsApp(phone: string): string {
  return phone.replace(/\D/g, "");
}

// Builds a full wa.me link for the admin to click, opening a chat
// with this specific customer. No pre-filled message — this is the
// admin-side link, used to reply to an inquiry already received.
export function buildWhatsAppLink(phone: string): string {
  const digitsOnly = normalizeForWhatsApp(phone);
  return `https://wa.me/${digitsOnly}`;
}