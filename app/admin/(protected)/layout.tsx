// =====================================================================
// PASTE THIS FILE AT: app/admin/layout.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// This is a Next.js "layout" file. In the App Router, a layout.tsx
// file automatically wraps around EVERY page inside the same folder
// (and its subfolders). Because this one lives at app/admin/, it will
// automatically wrap around every admin page we build:
// /admin/dashboard, /admin/products, /admin/inquiries, /admin/settings,
// and /admin/products/deleted — without us having to import it
// manually into each one.
//
// NOTE: app/admin/login/page.tsx has its own separate design and is
// NOT wrapped by this layout (Next.js only applies a layout to pages
// inside its own folder tree going forward from where it's placed —
// since login was built before this layout existed and sits in its
// own folder, confirm with the backend agent whether login should
// stay outside this layout, which is what we intended).
//
// WHAT IT DOES, STEP BY STEP:
// 1. Fetches the business settings (business name, logo) from the
//    database, so the sidebar always shows the CURRENT name/logo,
//    never an old or hardcoded one.
// 2. Renders the Sidebar component on the left.
// 3. Renders whatever page the admin is actually visiting
//    (Dashboard, Products, etc.) on the right, via `children`.
// =====================================================================

import { ReactNode } from "react";
// ReactNode: a TypeScript type meaning "anything React can render"
// (text, HTML elements, other components). Used below to say that
// this layout can wrap around any kind of page content.

import { Sidebar } from "@/components/admin/Sidebar";
// Our own Sidebar component (see components/admin/Sidebar.tsx).
// This is the navy left-hand navigation menu.

import { getBusinessSettings } from "@/lib/data/settings";
// A backend function (already built, not something we're creating).
// It reads the one row of business settings from the database —
// business name, logo URL, WhatsApp number, etc. — and returns it
// directly (not wrapped in a success/error object, since it's a
// plain "read" function, not a write action).

// AdminLayout: the actual layout component. Next.js calls this
// automatically for every admin page. `children` is whatever page
// the admin is currently viewing (e.g. the Dashboard page's content).
// Admin pages show live data and depend on who is logged in, so they
// must be rendered fresh on every request, never pre-built as static
// HTML during "npm run build".
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Get the live business settings from the database right now.
  const settings = await getBusinessSettings();

  return (
    // A flex container: Sidebar on the left, page content filling the
    // rest of the screen on the right.
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar
        businessName={settings?.business_name ?? "Relyon"}
        logoUrl={settings?.logo_url ?? null}
      />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}