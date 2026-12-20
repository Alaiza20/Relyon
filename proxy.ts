// proxy.ts: runs BEFORE every request that matches `config.matcher`
// below. This is our login gate for the admin area.
import { NextResponse } from "next/server";
import { auth } from "./auth";

// Wrapping our function in auth(...) makes NextAuth read the login
// cookie first and give us the result as `req.auth` (null = not logged in).
export const proxy = auth((req) => {
  const isLoggedIn = !!req.auth;
  const isLoginPage = req.nextUrl.pathname === "/admin/login";

  // Not logged in, and trying to open any admin page except login:
  // send them to the login page instead.
  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/admin/login", req.nextUrl.origin));
  }

  // Already logged in but opening the login page: skip it.
  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/admin/dashboard", req.nextUrl.origin));
  }

  // Otherwise let the request continue as normal.
  return NextResponse.next();
});

// Only run this gate for /admin and everything under it.
// The public website (/, /products, ...) is never affected.
export const config = {
  matcher: ["/admin/:path*"],
};