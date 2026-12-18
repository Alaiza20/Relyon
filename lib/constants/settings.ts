// How many days the admin must wait between changing the business
// WhatsApp number. Kept as a named constant, not a number buried in
// logic, specifically so it's trivial to change later (e.g. to 30)
// without having to go hunting through the validation/action code.
export const WHATSAPP_COOLDOWN_DAYS = 15;