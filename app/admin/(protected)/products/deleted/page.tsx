// =====================================================================
// PASTE THIS FILE AT: app/admin/products/deleted/page.tsx
// (This is the DELETED PRODUCTS page — a page nested INSIDE the
// products folder, at its own sub-address /admin/products/deleted.)
// =====================================================================
//
// WHAT THIS FILE IS:
// A temporary PLACEHOLDER page. It exists only so that the
// Dashboard's "Deleted Products" card, and a future "Deleted
// Products" link inside the real Products page, have somewhere real
// to go.
//
// This will be REPLACED later with the real list of archived products
// (with a "Restore" button per product), once we design and build
// that separately — nothing here is final.
// =====================================================================

export default function DeletedProductsPage() {
  return (
    <div className="px-4 py-6 md:px-8 md:py-8 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold text-gray-900 mb-2">
        Deleted Products
      </h1>
      <p className="text-sm text-gray-500">
        This page hasn&apos;t been built yet — coming soon.
      </p>
    </div>
  );
}