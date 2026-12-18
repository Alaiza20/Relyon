# Backend API Documentation

This file documents every backend function (Server Action or data-fetching
function) available for the frontend to use. Treat this as the source of
truth for how to call the backend — do not guess at function names,
parameters, or return shapes; if something isn't documented here, it
doesn't exist yet, and should be requested rather than assumed.

Shared types referenced below live in `lib/types/`.

---

## Conventions used across all backend functions

- Every write action (create/update/archive/recover) returns
  `ActionResult<T>` — check `result.success` before using `result.data`.
- All database field names are `snake_case` (matching the actual
  Postgres columns), while function *input* parameter names are
  `camelCase` (matching normal JavaScript/TypeScript convention). The
  backend handles this translation internally — the frontend should
  never need to convert between the two itself.
- Search inputs (like product search) are expected to be called
  frequently as the admin types. **The frontend is responsible for
  debouncing this input** (recommended: 300–400ms delay after the
  admin stops typing) before calling the backend function. The backend
  function itself has no debounce logic — it simply returns correct
  results for whatever input it's given, however often it's called.
- Products use **soft-delete only** — "deleting" a product never
  removes it from the database, it only sets `is_deleted: true`. There
  is no permanent delete anywhere in this system.

---

## Products

### getProducts(filters?: ProductFilters)

Location: `lib/data/products.ts`

Purpose: Returns a list of products. Used for both the normal Products
page and the Deleted History page — same function, different filter.

Input (`ProductFilters`, all optional):
- `search` — matches against product `name` or `sku`, case-insensitive
- `categoryId` — filter to one category
- `sort` — `"newest"` or `"oldest"` (defaults to newest)
- `includeDeleted` — `true` shows only archived products (Deleted
  History view); `false`/omitted shows only active products

Returns: an array of products, each including its `product_images`.

### getProductById(id: string)

Location: `lib/data/products.ts`

Purpose: Fetches a single product by id — used for the Edit Product
form. Returns `null` if no product with that id exists.

### getCategories()

Location: `lib/data/products.ts`

Purpose: Returns all categories (currently Gloves and Jackets),
ordered alphabetically — used to populate the category dropdown on
the Add/Edit Product form.

### getSpecificationDefaults(categoryId: string)

Location: `lib/data/products.ts`

Purpose: Returns the default specification values for a category, used
to pre-fill the Add Product form's specification fields the moment the
admin selects a category.

**Required frontend behavior:** when the admin selects a category in
the Add Product form, call this function with the selected category's
id, and pre-fill the 5 specification inputs with the returned values.
The admin must still be able to edit any of these values before
submitting — they are starting defaults, not fixed/locked values.

Returns: `{ material, size, quality, stitching, closure }` (all
strings), or `null` if the category id doesn't exist.

**Important:** do NOT build a custom "add specification" or dynamic
field builder — this is deliberately limited to exactly these 5 fixed
fields, for both categories, per explicit client requirement.

### createProduct(input: CreateProductInput)

Location: `app/admin/products/actions.ts`

Purpose: Creates a new product. **Admin login required.**

Input (`CreateProductInput`): `name`, `categoryId` required;
`description`, `material`, `size`, `quality`, `stitching`, `closure`,
`inStock`, `bestSeller`, `onSale`, `salePercentage` all optional.
`slug` and `sku` are generated automatically — never send them.

Note: if `onSale` is `true`, `salePercentage` must be one of
`15 | 20 | 25 | 30 | 40 | 45 | 50 | 55 | 60` — any other value, or a
missing value while `onSale` is true, is rejected.

Returns: `ActionResult<Product>`

### updateProduct(id: string, input: UpdateProductInput)

Location: `app/admin/products/actions.ts`

Purpose: Updates an existing product. **Admin login required.** Same
input shape as `CreateProductInput`, but every field is optional —
only send the fields that actually changed. The product's `slug` is
never regenerated on edit, even if the name changes (this protects
any existing links to the product).

Returns: `ActionResult<Product>`

### archiveProduct(id: string)

Location: `app/admin/products/actions.ts`

Purpose: Soft-deletes a product (sets `is_deleted: true`,
`deleted_at` to now). **Admin login required.** The product is never
actually removed from the database — it simply disappears from the
normal Products view and appears in Deleted History instead.

Returns: `ActionResult<Product>`

### recoverProduct(id: string)

Location: `app/admin/products/actions.ts`

Purpose: Restores an archived product (sets `is_deleted: false`,
`deleted_at` to `null`). **Admin login required.**

Returns: `ActionResult<Product>`

### Product specifications (structured fields)

Products have 5 structured specification fields: `material`, `size`,
`quality`, `stitching`, `closure`. These same 5 fields apply to every
category (currently Gloves and Jackets) — only their *default*
pre-filled values differ per category (see `getSpecificationDefaults`
above). There is no Minimum Order Quantity field — it has been
removed from the schema entirely.

See `lib/types/product.ts` for the exact shape of `Product`,
`CreateProductInput`, and `UpdateProductInput`. Note: `material`,
`size`, `quality`, `stitching`, and `closure` are all optional strings
on the input types — the backend does not apply defaults itself; it
only validates and stores whatever it receives. Pre-filling is
entirely a frontend responsibility, using `getSpecificationDefaults`.

---

## Inquiries

There are no visitor accounts anywhere in this project. Submitting an
inquiry requires no login — any visitor browsing the site can submit
one freely.

### createInquiry(input: CreateInquiryInput)

Location: `app/admin/inquiries/actions.ts`

Purpose: Saves a new inquiry from the visitor-facing product page
inquiry form. **No login required** — this is a public action.

Input: `{ productId, name, phone, message? }` — `message` is
optional; everything else is required.

Returns: `ActionResult<Inquiry>`

### updateInquiryStatus(id: string, input: UpdateInquiryStatusInput)

Location: `app/admin/inquiries/actions.ts`

Purpose: Changes an inquiry's status. **Admin login required.**

Input: `{ status: "new" | "contacted" | "closed" }`

Returns: `ActionResult<Inquiry>`

### getInquiries(filters?: InquiryFilters)

Location: `lib/data/inquiries.ts`

Purpose: Returns inquiries, newest first, optionally filtered by
`status` and/or `productId`. Each inquiry includes its related
product's `name` and `sku`.

### getInquiryById(id: string)

Location: `lib/data/inquiries.ts`

Purpose: Returns a single inquiry by id, or `null` if not found.

### WhatsApp link (admin side)

Location: `lib/generators/phone.ts`

`buildWhatsAppLink(phone: string)` returns a ready-to-use
`https://wa.me/...` link for the admin to click, opening a chat with
that specific customer. **No pre-filled message** on this side — that
only applies to the visitor-facing "Contact on WhatsApp" button,
which is a separate, frontend-only mechanism that never touches the
database.

**Required frontend behavior:** render each inquiry's phone number as
a clickable link using `buildWhatsAppLink(inquiry.phone)`, not the
raw `inquiry.phone` value directly — the raw value may contain
spaces, dashes, or a leading `+`, which `wa.me` does not reliably
handle.

---

## Dashboard



All functions in this section require admin login — enforced at the
backend (not just by hiding navigation on the frontend).

### getDashboardStats()

Location: `app/admin/dashboard/actions.ts`

Purpose: Returns the 4 dashboard stat card numbers in one call.

Returns: `ActionResult<DashboardStats>` —
`{ totalProducts, totalInquiries, deletedProductsCount, monthlyVisitors }`

- `totalProducts` — active (non-archived) products only
- `totalInquiries` — all inquiries, regardless of status
- `deletedProductsCount` — archived products (for the "Deleted
  Products" card — this card should link to the Deleted Products
  History page)
- `monthlyVisitors` — **currently always `null`.** Real visitor
  tracking requires the site to be deployed on Vercel with Web
  Analytics enabled, which has not happened yet. **Required frontend
  behavior:** when this is `null`, display something like "Not yet
  available" on this card — never show `0` or a fake number.

### getRecentInquiries(limit?: number)

Location: `app/admin/dashboard/actions.ts`

Purpose: Returns a trimmed list of the most recent inquiries, for the
dashboard's "Recent Inquiries" table. Defaults to 5 if `limit` is
omitted.

Returns: `ActionResult<DashboardInquiryPreview[]>` — each item is
`{ id, name, phone, productName, status, created_at }`. This is
intentionally a smaller shape than the full `Inquiry` type (no
`message` field) — if the admin wants to see the full inquiry
(including its message), use the full Inquiries page, which calls
`getInquiries()` instead (see Inquiries section above).

### getDeletedProductsHistory()

Location: `app/admin/dashboard/actions.ts`

Purpose: Returns every archived product (`is_deleted: true`),
including `deleted_at`, for the Deleted Products History page. This
is an admin-protected wrapper around the existing `getProducts`
function (`includeDeleted: true`) — the underlying logic is identical
to what Products already supports, just re-exposed here with an
explicit login check for this specific entry point.

Returns: `ActionResult<Product[]>`

**Restoring a product:** use the existing `recoverProduct(id)`
function, documented in the Products section above — no separate
restore function exists for this page, it reuses the same one.

---

## Settings

All functions in this section require admin login, enforced at the
backend.

### getBusinessSettings()

Location: `lib/data/settings.ts`

Purpose: Returns the single business settings row — business name,
logo, contact info, WhatsApp number, Facebook/Instagram links. There
is always exactly one row.

**This is the ONE source of truth.** Every component that displays
the business name, logo, WhatsApp number, or social links (admin
sidebar, admin login page, visitor header/footer, "Contact on
WhatsApp" buttons) must call this function — none should hardcode
these values separately. When any of these values change,
`updateBusinessSettings` (below) triggers revalidation so the new
value appears immediately everywhere.

**Facebook/Instagram display rule:** if `facebook_url` or
`instagram_url` is `null`/empty, hide that platform's icon entirely
in the footer — no placeholder, no broken link.

### updateBusinessSettings(input: UpdateBusinessSettingsInput)

Location: `app/admin/settings/actions.ts`

Purpose: Updates any subset of the business settings fields. Every
field is optional — only send what actually changed.

**WhatsApp cooldown rule:** if `whatsappNumber` is included in the
input and differs from the current value, the backend checks whether
15 days (`WHATSAPP_COOLDOWN_DAYS`) have passed since it was last
changed. If not enough time has passed, the function returns a
`WhatsAppCooldownError` instead of `ActionResult` — check for
`nextAllowedChangeAt` in the response to know which shape you got.
**First-ever change is always allowed** (no cooldown applies if the
number has never been changed before).

**Required frontend behavior:** while in cooldown, show the WhatsApp
field as read-only/disabled with a message stating the exact date
from `nextAllowedChangeAt` — do not just silently block the save
button, since the restriction must be visible and must survive a
page refresh.

Returns: `ActionResult<BusinessSettings> | WhatsAppCooldownError`

### changePassword(input: ChangePasswordInput)

Location: `app/admin/settings/actions.ts`

Purpose: Changes the currently logged-in admin's own password.
Requires `currentPassword`, `newPassword`, `confirmNewPassword` — the
current password is verified before any change is made.

Returns: `ActionResult<{ message: string }>`

### Forgot password — no email flow exists

There is no "Forgot Password" link or page anywhere in this project,
and none should be built. If the admin forgets their password, the
process is: contact the developer directly, who runs a terminal-only
script (`npm run reset-admin`, documented separately in
`docs/admin-password-reset.md`) to set a new password directly in the
database. This is intentional, given there is exactly one admin
account.

### Logout

No backend function needed — reuses NextAuth's existing `signOut()`.
The "are you sure you want to log out?" confirmation step is a
frontend-only interaction.