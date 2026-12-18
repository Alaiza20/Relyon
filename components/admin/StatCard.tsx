// =====================================================================
// PASTE THIS FILE AT: components/admin/StatCard.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// One reusable "stat card" component — the small white boxes at the
// top of the Dashboard showing a number and a label (e.g. "Total
// Products: 248"). Used 4 times on the Dashboard page, once per card,
// so we only write this layout once instead of 4 times.
//
// WHO USES THIS FILE:
// app/admin/dashboard/page.tsx imports this and renders it 4 times.
//
// SPECIAL CASE — MONTHLY VISITORS:
// 3 of the 4 cards are simple: show a number, optionally link
// somewhere when clicked. The 4th card (Monthly Visitors) is
// different — it has its own two-state logic (a real number vs. "No
// Tracking Available") and opens an informational popup when clicked.
// That's why this file has an if/else near the top: one path for the
// simple cards, one path for the special Monthly Visitors card.
//
// WHY IT'S A "CLIENT COMPONENT" ("use client"):
// Needs to remember whether the Monthly Visitors popup is currently
// open — that's interactive state, which only works in the browser.
// =====================================================================

"use client";

import Link from "next/link";
// Next.js's link component — used so a card can navigate to another
// admin page (e.g. clicking "Total Products" goes to /admin/products).

import { useState } from "react";
// Lets this component remember one thing: is the Monthly Visitors
// popup currently open or closed?

import { MonthlyVisitorsPanel } from "./MonthlyVisitorsPanel";
// Our own component (same folder) — the actual popup that explains
// what "Monthly Visitors" means. See MonthlyVisitorsPanel.tsx.

// The data this component needs from whoever uses it (the Dashboard
// page):
// - label: the card's title, e.g. "Total Products"
// - value: the number to show (or null if not available yet)
// - href: optional — if given, clicking the card navigates there
// - variant: "default" for normal cards, "monthlyVisitors" for the
//   special 4th card
type StatCardProps = {
  label: string;
  value: number | null;
  href?: string;
  variant?: "default" | "monthlyVisitors";
};

export function StatCard({ label, value, href, variant = "default" }: StatCardProps) {
  // Tracks whether the Monthly Visitors popup is open. Only matters
  // when variant === "monthlyVisitors".
  const [panelOpen, setPanelOpen] = useState(false);

  // ---- PATH 1: the Monthly Visitors special card ----
  if (variant === "monthlyVisitors") {
    // The rule we locked in: only treat it as "tracking is working"
    // if value is a real number AND greater than 0. Everything else
    // (null, exactly 0, or missing) counts as "no tracking available"
    // — we never show a bare "0" to the admin.
    const hasTracking = value !== null && value > 0;

    return (
      <>
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="text-left bg-white border border-gray-200 rounded-xl p-4 hover:border-brand-navy transition-colors"
        >
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          {hasTracking ? (
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
          ) : (
            <p className="text-base font-medium text-gray-400">No Tracking Available</p>
          )}
        </button>

        {/* The popup itself — only visually appears when panelOpen is true
            (that logic lives inside MonthlyVisitorsPanel.tsx itself) */}
        <MonthlyVisitorsPanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          hasTracking={hasTracking}
          value={value}
        />
      </>
    );
  }

  // ---- PATH 2: a normal, simple stat card ----
  // The actual visible content: label on top, big number below.
  const content = (
    <>
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">{value ?? "—"}</p>
    </>
  );

  // If a link was given, make the whole card clickable and navigate
  // there. Otherwise, just show it as a plain, non-clickable box.
  if (href) {
    return (
      <Link href={href} className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-brand-navy transition-colors">
        {content}
      </Link>
    );
  }

  return <div className="bg-white border border-gray-200 rounded-xl p-4">{content}</div>;
}