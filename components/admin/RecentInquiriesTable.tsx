// =====================================================================
// PASTE THIS FILE AT: components/admin/RecentInquiriesTable.tsx
// =====================================================================
//
// WHAT THIS FILE IS:
// The small table on the Dashboard page listing the most recent
// customer inquiries (Name, Phone, Product, Status, Date). Clicking
// a name navigates to the main Inquiries page — it does NOT open any
// detail popup here on the Dashboard (that only happens on the actual
// Inquiries page itself, per what was agreed).
//
// WHO USES THIS FILE:
// app/admin/dashboard/page.tsx renders this, passing in the list of
// inquiries it already fetched from the backend.
//
// WHY THIS IS NOT A "CLIENT COMPONENT":
// It doesn't need any clicking/state logic of its own — Link handles
// navigation on its own. So this can stay a plain Server Component
// (no "use client" needed), which is slightly more efficient.
// =====================================================================

import Link from "next/link";
// Next.js's link component, used so clicking a customer's name
// navigates to the Inquiries page.

// This shape matches "DashboardInquiryPreview" from the backend docs.
// It's a SMALLER version of a full inquiry — no message text, since
// this is just a quick preview on the Dashboard.
type DashboardInquiryPreview = {
  id: string;
  name: string;
  phone: string;
  productName: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

// The background/text color for each status pill.
const STATUS_STYLES: Record<DashboardInquiryPreview["status"], string> = {
  new: "bg-amber-100 text-amber-700",
  contacted: "bg-blue-100 text-blue-700",
  closed: "bg-gray-100 text-gray-600",
};

// The human-readable label shown inside each status pill.
const STATUS_LABEL: Record<DashboardInquiryPreview["status"], string> = {
  new: "New",
  contacted: "Contacted",
  closed: "Closed",
};

// The data this component needs: the list of recent inquiries to show.
export function RecentInquiriesTable({ inquiries }: { inquiries: DashboardInquiryPreview[] }) {
  // Sort the list so the NEWEST inquiry is always first, even if the
  // backend's own ordering ever changes — this is a safety net for a
  // requirement that was specifically called "must always be true".
  const sorted = [...inquiries].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // If there are no inquiries yet at all, show a simple message
  // instead of an empty table.
  if (sorted.length === 0) {
    return <p className="px-5 py-8 text-sm text-gray-500 text-center">No inquiries yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500 border-b border-gray-100">
            <th className="px-5 py-3 font-medium">Name</th>
            <th className="px-5 py-3 font-medium">Phone</th>
            <th className="px-5 py-3 font-medium">Product</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {/* One row per inquiry */}
          {sorted.map((inquiry) => (
            <tr key={inquiry.id} className="border-b border-gray-50 last:border-0">
              <td className="px-5 py-3">
                {/* Clicking the name goes to the full Inquiries page */}
                <Link href="/admin/inquiries" className="font-medium text-gray-900 hover:text-brand-navy">
                  {inquiry.name}
                </Link>
              </td>
              <td className="px-5 py-3 text-gray-600">{inquiry.phone}</td>
              <td className="px-5 py-3 text-gray-600">{inquiry.productName}</td>
              <td className="px-5 py-3">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[inquiry.status]}`}>
                  {STATUS_LABEL[inquiry.status]}
                </span>
              </td>
              <td className="px-5 py-3 text-gray-500">
                {new Date(inquiry.created_at).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}