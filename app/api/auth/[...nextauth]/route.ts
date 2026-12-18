// Import the "handlers" we exported from auth.ts — this is the actual
// logic that responds to login/logout requests
import { handlers } from "@/auth";

// NextAuth needs to respond to two types of requests:
// - GET: used when checking session status, loading the login page, etc.
// - POST: used when actually submitting a login form
// Exporting both here tells Next.js "send those requests to NextAuth"
export const { GET, POST } = handlers;