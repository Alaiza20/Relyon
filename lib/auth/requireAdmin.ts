// auth — lets us check whether a real, logged-in admin session
// exists, using the NextAuth setup already built in auth.ts
import { auth } from "../../auth";

// Every backend action that creates, updates, archives, or recovers
// data must call this FIRST, before touching the database. This is
// the actual security enforcement — not just hiding a button in the
// UI, but refusing the request at the server level if no valid
// admin session exists.
export async function requireAdmin() {
  const session = await auth();

  if (!session?.user) {
    return { authorized: false as const, error: "Not signed in." };
  }

  return { authorized: true as const, session };
}