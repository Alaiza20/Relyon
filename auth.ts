// NextAuth — the library that handles login, sessions, and cookies
import NextAuth from "next-auth";

// Credentials provider — lets us build a normal email + password login,
// instead of using Google/GitHub/etc. login buttons
import Credentials from "next-auth/providers/credentials";

// prisma — the single shared database connection used across the
// whole project, instead of each file creating its own
import { prisma } from "./lib/prisma";

// bcryptjs — used to safely check a typed-in password against the
// securely hashed password stored in the database, without ever
// knowing or storing the real password
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      // Tells NextAuth this login form expects an email and a password field
      credentials: {
        email: {},
        password: {},
      },

      // This function runs every time someone tries to log in.
      // It decides: is this a real admin, or not?
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "");
        const password = String(credentials?.password ?? "");

        // Look up the admin in the database by the email they typed
        const admin = await prisma.admins.findUnique({
          where: { email },
        });

        // If no admin exists with that email, reject the login attempt
        if (!admin) {
          return null;
        }

        // Compare the password they typed against the securely hashed
        // password stored in the database — this never exposes or
        // reconstructs the real password, it only checks if they match
        const passwordMatches = await bcrypt.compare(
          password,
          admin.password_hash
        );

        // If the password doesn't match, reject the login attempt
        if (!passwordMatches) {
          return null;
        }

        // If we reach this point, the login is valid — return the
        // admin's basic info, which NextAuth will store in the session
        return {
          id: admin.id,
          email: admin.email,
          role: admin.role,
        };
      },
    }),
  ],

  // Tells NextAuth to send people to our own custom login page,
  // instead of a default page NextAuth would otherwise generate
  pages: {
    signIn: "/admin/login",
  },

  // Tells NextAuth to store session info as an encrypted token in a
  // cookie (using our AUTH_SECRET), rather than a separate database
  // table — simpler, since we only ever have one admin account
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 60, // 60 days
  },

  // Without this block, NextAuth only automatically carries a few
  // default fields (like email) from authorize() into the actual
  // session your app reads from later — custom fields like "id" and
  // "role" get silently dropped unless we explicitly tell it to keep
  // them, using these two functions.
  callbacks: {
    // Runs right after a successful login, and again on every
    // request afterward. "user" is only present on the very first
    // run, right after authorize() returns.
    async jwt({ token, user }) {
      // Fresh login: store who logged in and WHEN.
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.loginAt = Date.now();
        return token;
      }

            // Every later request: check the admin row again.
      // "as" tells TypeScript what type these token fields hold.
      const adminId = token.id as string | undefined;
      const loginAt = token.loginAt as number | undefined;
      if (!adminId || !loginAt) return null;

      const admin = await prisma.admins.findUnique({
        where: { id: adminId },
        select: { updated_at: true },
      });

      // Account deleted, or email/password changed after this login:
      // returning null makes NextAuth throw this login cookie away.
      if (!admin || admin.updated_at.getTime() > loginAt) {
        return null;
      }

      return token;
    },

    // Runs whenever any part of the app asks "who's logged in?"
    // (e.g. requireAdmin()). Copies id/role from the token onto the
    // actual session object the rest of the app reads from.
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
});