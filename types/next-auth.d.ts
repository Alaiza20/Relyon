// Tells TypeScript about the extra fields our login adds.
//
// By default NextAuth only knows a user has a name, email and image.
// Our login also keeps the admin's "id" and "role" (see the callbacks
// in auth.ts). Without this file, TypeScript doesn't know those fields
// exist and the build refuses to continue.
//
// This file only describes types. It changes no behaviour at all.

import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  // The user object returned by authorize() in auth.ts
  interface User {
    role?: string;
  }

  // The session that the rest of the app reads (requireAdmin, etc.)
  interface Session {
    user: {
      id: string;
      role?: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  // The token stored in the login cookie
  interface JWT {
    id?: string;
    role?: string;
    loginAt?: number; // when this login happened (milliseconds)
  }
}