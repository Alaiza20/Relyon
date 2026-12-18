// =====================================================================
// PASTE THIS FILE AT: app/admin/dashboard/page.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// The actual Dashboard page — what the admin sees at the URL
// /admin/dashboard. This is the ONLY real page we're building right
// now; Products, Inquiries, and Settings are placeholder pages for
// the moment (see those files separately).
//
// WHY THIS IS A "SERVER COMPONENT" (no "use client" at the top):
// This page doesn't need any click/typing interactivity of its own —
// it just fetches data and displays it. So it can run entirely on the
// server, which is faster and keeps the database-reading code off the
// visitor's browser entirely.
//
// NOTE: app/admin/dashboard/actions.ts ALREADY EXISTS (built by the
// backend agent) — we are NOT creating or touching that file. We are
// only calling the functions it already exports.
// =====================================================================

import Link from "next/link";
// Next.js's link component — used for the "View All Inquiries" link.

import { StatCard } from "@/components/admin/StatCard";
// Our own component — one of the 4 small white boxes at the top.

import { RecentInquiriesTable } from "@/components/admin/RecentInquiriesTable";
// Our own component — the table listing recent inquiries.

import { getDashboardStats, getRecentInquiries } from "./actions";
// Backend functions that ALREADY EXIST in app/admin/dashboard/actions.ts
// (same folder as this page, hence "./actions").
// - getDashboardStats(): returns the 4 numbers for the stat cards.
// - getRecentInquiries(limit): returns the most recent inquiries.
// Both return an "ActionResult" — an object with either
// { success: true, data: ... } or { success: false, error: ... } —
// so we always check `.success` before using `.data`.

// DashboardPage: the actual page component. Next.js shows this
// automatically when someone visits /admin/dashboard.
export default async function DashboardPage() {
  // Fetch both pieces of data at the same time (instead of one after
  // the other) to load the page faster.
  const [statsResult, inquiriesResult] = await Promise.all([
    getDashboardStats(),
    getRecentInquiries(5), // ask for the 5 most recent inquiries
  ]);

  // If the fetch succeeded, use the real data. If it failed for some
  // reason, fall back to null/empty so the page doesn't crash — the
  // cards will just show "—" or an empty table instead.
  const stats = statsResult.success ? statsResult.data : null;
  const recentInquiries = inquiriesResult.success ? inquiriesResult.data : [];

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-1">Dashboard</h1>
      <p className="text-sm text-gray-500 mb-6">
        Your products and wholesale inquiries at a glance.
      </p>

      {/* The 4 stat cards, side by side on desktop, stacking on mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Products"
          value={stats?.totalProducts ?? null}
          href="/admin/products"
        />
        <StatCard
          label="Total Inquiries"
          value={stats?.totalInquiries ?? null}
          href="/admin/inquiries"
        />
        <StatCard
          label="Deleted Products"
          value={stats?.deletedProductsCount ?? null}
          href="/admin/products/deleted"
        />
        <StatCard
          label="Monthly Visitors"
          value={stats?.monthlyVisitors ?? null}
          variant="monthlyVisitors" // tells StatCard to use its special logic
        />
      </div>

      {/* The Recent Inquiries section */}
      <section className="bg-white border border-gray-200 rounded-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Inquiries</h2>
          <Link href="/admin/inquiries" className="text-sm font-medium text-brand-navy hover:underline">
            View All Inquiries
          </Link>
        </div>
        <RecentInquiriesTable inquiries={recentInquiries} />
      </section>
    </div>
  );
}