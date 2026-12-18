// =====================================================================
// PASTE THIS FILE AT: components/admin/Sidebar.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// The navy left-hand navigation menu shown on every admin page. On
// desktop/tablet it's a permanent sidebar. On mobile, it collapses
// into a hamburger (3-line) icon that opens a dropdown menu instead,
// since a full sidebar doesn't fit on a small screen.
//
// WHO USES THIS FILE:
// app/admin/layout.tsx imports this and renders it automatically
// above every admin page — we don't need to add it to each page
// ourselves.
//
// WHY IT'S A "CLIENT COMPONENT" ("use client" at the top):
// Most of our pages can be plain Server Components (code that only
// runs on the server, never sent to the browser). But this file needs
// to react to the admin CLICKING things — opening/closing the mobile
// menu — which requires JavaScript running in the browser. "use
// client" tells Next.js: "this file needs to run in the browser, not
// just on the server."
// =====================================================================

"use client";

import { useState } from "react";
// useState: a React function that lets a component "remember" a value
// between re-renders — here, whether the mobile menu is currently
// open or closed.

import Link from "next/link";
// Next.js's built-in link component. Like a normal <a> tag, but it
// navigates between pages without a full page reload, which is
// faster.

import Image from "next/image";
// Next.js's built-in image component. Automatically optimizes images
// (resizes, compresses) instead of us using a plain <img> tag.

import { usePathname } from "next/navigation";
// A function that tells us the CURRENT page's URL path (e.g.
// "/admin/products"). We use this to highlight whichever nav item
// matches the page the admin is currently on.

import { signOut } from "next-auth/react";
// From NextAuth (the authentication library already set up for
// login). Calling signOut() logs the admin out and can redirect them
// afterward. ASSUMPTION: this matches how the real login/auth is
// built — worth confirming with the backend agent since I haven't
// seen the actual auth.ts file myself.

// The 4 nav links shown in the sidebar, in order.
const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inquiries", label: "Inquiries" },
  { href: "/admin/settings", label: "Settings" },
];

// The data this component needs from its parent (app/admin/layout.tsx):
// the business name and logo URL, both coming from the database.
type SidebarProps = {
  businessName: string;
  logoUrl: string | null; // null means: no logo uploaded yet
};

export function Sidebar({ businessName, logoUrl }: SidebarProps) {
  // Tracks whether the mobile dropdown menu is open. Starts closed.
  const [mobileOpen, setMobileOpen] = useState(false);

  // The current page's path, e.g. "/admin/products".
  const pathname = usePathname();

  // isActive: a small helper function. Returns true if the given nav
  // link matches the page we're currently on (so we can highlight it).
  const isActive = (href: string) =>
    pathname === href || pathname?.startsWith(href + "/");

  return (
    <>
      {/* ---- MOBILE TOP BAR (only visible below the "md" breakpoint) ---- */}
      <div className="md:hidden flex items-center justify-between bg-brand-navy text-white px-4 py-3">
        <div className="flex items-center gap-2">
          <LogoMark logoUrl={logoUrl} businessName={businessName} />
          <span className="font-semibold">{businessName}</span>
        </div>
        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2 -mr-2"
        >
          {/* A hamburger icon that turns into an X when the menu is open */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            {mobileOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* ---- MOBILE DROPDOWN MENU (only shows when mobileOpen is true) ---- */}
      {mobileOpen && (
        <nav className="md:hidden bg-brand-navy text-white px-2 pb-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)} // close menu after a tap
              className={`block px-3 py-2 rounded-md text-sm font-medium ${
                isActive(item.href)
                  ? "bg-brand-navy-light text-white"
                  : "text-blue-100 hover:bg-brand-navy-light"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-blue-100 hover:bg-brand-navy-light"
          >
            Sign Out
          </button>
        </nav>
      )}

      {/* ---- DESKTOP SIDEBAR (hidden on mobile, shown from "md" up) ---- */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 bg-brand-navy text-white min-h-screen">
        <div className="flex items-center gap-2 px-4 py-5">
          <LogoMark logoUrl={logoUrl} businessName={businessName} />
          <span className="font-semibold text-base leading-tight">{businessName}</span>
        </div>

        <nav className="flex-1 px-2 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block px-3 py-2 rounded-md text-sm font-medium ${
                isActive(item.href)
                  ? "bg-brand-navy-light text-white"
                  : "text-blue-100 hover:bg-brand-navy-light"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="px-2 pb-4">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-blue-100 hover:bg-brand-navy-light"
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

// LogoMark: a small helper component used twice above (mobile bar +
// desktop sidebar), so we don't repeat this logic twice.
// If a real logo URL exists, show the actual uploaded image.
// If not (logoUrl is null — no logo uploaded yet in Settings), show
// a simple fallback: a white square with the business name's first
// letter, so the sidebar never looks broken.
function LogoMark({ logoUrl, businessName }: { logoUrl: string | null; businessName: string }) {
  if (logoUrl) {
    return (
      <Image
        src={logoUrl}
        alt={`${businessName} logo`}
        width={28}
        height={28}
        // object-contain: keeps the image's real proportions instead
        // of stretching/squishing it to fit the 28x28 box — important
        // since a real logo may not be a perfect square.
        className="rounded object-contain"
      />
    );
  }
  return (
    <div className="w-7 h-7 rounded bg-white flex items-center justify-center text-brand-navy font-bold text-sm">
      {businessName.charAt(0)}
    </div>
  );
}