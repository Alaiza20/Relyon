// =====================================================================
// PASTE THIS FILE AT: app/admin/products/page.tsx
// (This is the PRODUCTS list page — not Dashboard, not Inquiries.)
// =====================================================================
//
// WHAT THIS FILE IS:
// A temporary PLACEHOLDER page. It exists only so that links pointing
// to /admin/products (from the sidebar and from a Dashboard card)
// have somewhere real to go, instead of showing a 404 error.
//
// This will be REPLACED later with the real Products page (the list,
// search, add/edit form, etc.) once we design and build that
// separately — nothing here is final.
// =====================================================================

export default function ProductsPage() {
  return (
    <div className="px-4 py-6 md:px-8 md:py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-2">Products</h1>
      <p className="text-sm text-gray-500">
        This page hasn&apos;t been built yet — coming soon.
      </p>
    </div>
  );
}