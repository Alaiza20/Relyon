// Loads environment variables since this script runs standalone
import "dotenv/config";

import { prisma } from "../lib/prisma";

// _Inner versions — used directly here since a terminal script has
// no browser session for requireAdmin() to check. The real website
// never uses these directly, only the secure wrapped versions.
// Inner functions (no login check) now live in lib/services
import {
  _createProductInner,
  _updateProductInner,
  _archiveProductInner,
  _recoverProductInner,
} from "../lib/services/products";
// Secure wrappers (with login check) stay in the "use server" file
import {
  createProduct, // the SECURE wrapper — used once below, deliberately
} from "../app/admin/(protected)/products/actions";

import {
  getProducts,
  getProductById,
  getCategories,
  getSpecificationDefaults,
} from "../lib/data/products";

// Track every test product id we create, so we can clean them all
// up (archive) at the end regardless of which tests pass or fail.
const createdIds: string[] = [];

function logResult(label: string, pass: boolean, detail?: unknown) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`, detail ?? "");
}

async function main() {
  const glovesCategory = await prisma.categories.findFirst({
    where: { slug: "gloves" },
  });
  const jacketsCategory = await prisma.categories.findFirst({
    where: { slug: "jackets" },
  });

  if (!glovesCategory || !jacketsCategory) {
    console.log(
      "Both a 'gloves' and 'jackets' category must exist before running this test."
    );
    return;
  }

  // ===================================================
  // 1. Basic create, with all 5 spec fields
  // ===================================================
  console.log("\n=== 1. Create product with all 5 spec fields ===");
  const created = await _createProductInner({
    name: "Test Insulated Gloves",
    categoryId: glovesCategory.id,
    material: "Premium Leather",
    size: "S / M / L / XL",
    quality: "High Quality",
    stitching: "Machine Stitch",
    closure: "Velcro Strap",
    inStock: true,
    onSale: true,
    salePercentage: 20,
  });
  logResult("create succeeded", created.success, created.success ? created.data.sku : created.error);
  if (created.success) createdIds.push(created.data.id);

  // ===================================================
  // 2. getProductById — real id
  // ===================================================
  console.log("\n=== 2. getProductById (real id) ===");
  if (created.success) {
    const fetched = await getProductById(created.data.id);
    logResult("returns correct product", fetched?.id === created.data.id, fetched?.name);
  }

  // ===================================================
  // 3. getProductById — fake id
  // ===================================================
  console.log("\n=== 3. getProductById (fake id) ===");
  const fakeFetch = await getProductById("00000000-0000-0000-0000-000000000000");
  logResult("returns null cleanly, no crash", fakeFetch === null);

  // ===================================================
  // 4. getCategories
  // ===================================================
  console.log("\n=== 4. getCategories ===");
  const categories = await getCategories();
  const names = categories.map((c) => c.name);
  logResult(
    "includes Gloves and Jackets",
    names.includes("Gloves") && names.includes("Jackets"),
    names
  );

  // ===================================================
  // 5. getSpecificationDefaults — Gloves
  // ===================================================
  console.log("\n=== 5. getSpecificationDefaults (Gloves) ===");
  const glovesDefaults = await getSpecificationDefaults(glovesCategory.id);
  logResult(
    "returns correct Gloves defaults",
    glovesDefaults?.closure === "Velcro Strap" && glovesDefaults?.material === "Premium Leather",
    glovesDefaults
  );

  // ===================================================
  // 6. getSpecificationDefaults — Jackets
  // ===================================================
  console.log("\n=== 6. getSpecificationDefaults (Jackets) ===");
  const jacketsDefaults = await getSpecificationDefaults(jacketsCategory.id);
  logResult(
    "returns correct Jackets defaults",
    jacketsDefaults?.closure === "Zipper",
    jacketsDefaults
  );

  // ===================================================
  // 7. Search
  // ===================================================
  console.log("\n=== 7. getProducts search ===");
  const searchResults = await getProducts({ search: "Insulated" });
  logResult(
    "search finds the test product",
    created.success && searchResults.some((p) => p.id === created.data.id),
    searchResults.map((p) => p.name)
  );

  // ===================================================
  // 8. Sort newest vs oldest
  // ===================================================
  console.log("\n=== 8. Sort newest vs oldest ===");
  const second = await _createProductInner({
    name: "Second Sort Test Product",
    categoryId: glovesCategory.id,
  });
  if (second.success) createdIds.push(second.data.id);

  const newestFirst = await getProducts({ sort: "newest" });
  const oldestFirst = await getProducts({ sort: "oldest" });
  const reversed =
    newestFirst.length > 1 &&
    newestFirst[0].id === oldestFirst[oldestFirst.length - 1].id;
  logResult("sort order actually changes", reversed);

  // ===================================================
  // 9. Empty name — should be rejected
  // ===================================================
  console.log("\n=== 9. Create with empty name (should fail) ===");
  const emptyName = await _createProductInner({
    name: "",
    categoryId: glovesCategory.id,
  });
  logResult("correctly rejected", emptyName.success === false, emptyName.success ? "" : emptyName.error);

  // ===================================================
  // 10. Garbage name — should succeed, no format rule exists
  // ===================================================
  console.log("\n=== 10. Create with garbage name '189u8ejla-fjfdsa' ===");
  const garbage = await _createProductInner({
    name: "189u8ejla-fjfdsa",
    categoryId: glovesCategory.id,
  });
  logResult(
    "saved as-is (no name format restriction exists)",
    garbage.success,
    garbage.success ? { name: garbage.data.name, slug: garbage.data.slug } : garbage.error
  );
  if (garbage.success) createdIds.push(garbage.data.id);

  // ===================================================
  // 11. Changing multiple specification values
  // ===================================================
  console.log("\n=== 11. Update multiple spec fields, confirm others unchanged ===");
  if (created.success) {
    const specUpdate = await _updateProductInner(created.data.id, {
      material: "Genuine Leather",
      quality: "Heavy Duty",
      // size, stitching, closure intentionally NOT included —
      // they should remain whatever they were before
    });
    const stillCorrect =
      specUpdate.success &&
      specUpdate.data.material === "Genuine Leather" &&
      specUpdate.data.quality === "Heavy Duty" &&
      specUpdate.data.size === "S / M / L / XL" &&
      specUpdate.data.stitching === "Machine Stitch" &&
      specUpdate.data.closure === "Velcro Strap";
    logResult(
      "changed fields updated, untouched fields preserved",
      !!stillCorrect,
      specUpdate.success ? specUpdate.data : specUpdate.error
    );
  }

  // ===================================================
  // 12. Duplicate name handling
  // ===================================================
  console.log("\n=== 12. Duplicate name — slug should auto-append -2 ===");
  const dup1 = await _createProductInner({
    name: "Duplicate Name Test",
    categoryId: glovesCategory.id,
  });
  const dup2 = await _createProductInner({
    name: "Duplicate Name Test",
    categoryId: glovesCategory.id,
  });
  if (dup1.success) createdIds.push(dup1.data.id);
  if (dup2.success) createdIds.push(dup2.data.id);
  logResult(
    "second product's slug ends in -2",
    dup1.success && dup2.success && dup2.data.slug === `${dup1.data.slug}-2`,
    { first: dup1.success ? dup1.data.slug : dup1.error, second: dup2.success ? dup2.data.slug : dup2.error }
  );

  // ===================================================
  // 13. onSale true with no salePercentage — should be rejected
  // ===================================================
  console.log("\n=== 13. onSale true, no salePercentage (should fail) ===");
  const badSale = await _createProductInner({
    name: "Bad Sale Test",
    categoryId: glovesCategory.id,
    onSale: true,
  });
  logResult("correctly rejected", badSale.success === false, badSale.success ? "" : badSale.error);

  // ===================================================
  // 14. Update a product that doesn't exist
  // ===================================================
  console.log("\n=== 14. Update fake id (should fail cleanly) ===");
  const fakeUpdate = await _updateProductInner(
    "00000000-0000-0000-0000-000000000000",
    { name: "Doesn't Matter" }
  );
  logResult("clean 'not found' error, no crash", fakeUpdate.success === false, fakeUpdate.success ? "" : fakeUpdate.error);

  // ===================================================
  // 15. Archive an already-archived product
  // ===================================================
  console.log("\n=== 15. Archive an already-archived product ===");
  if (created.success) {
    await _archiveProductInner(created.data.id); // first archive
    const secondArchive = await _archiveProductInner(created.data.id); // archive again
    logResult(
      "no crash, stays archived",
      secondArchive.success && secondArchive.data.is_deleted === true,
      secondArchive.success ? secondArchive.data.is_deleted : secondArchive.error
    );
  }

  // ===================================================
  // 16. Recover a product that was never archived
  // ===================================================
  console.log("\n=== 16. Recover a product that was never archived ===");
  if (second.success) {
    const neverArchivedRecover = await _recoverProductInner(second.data.id);
    logResult(
      "no crash, stays not-deleted",
      neverArchivedRecover.success && neverArchivedRecover.data.is_deleted === false,
      neverArchivedRecover.success ? neverArchivedRecover.data.is_deleted : neverArchivedRecover.error
    );
  }

  // ===================================================
  // 17. Secure wrapper with NO session — should be blocked
  // ===================================================
  console.log("\n=== 17. createProduct (secure wrapper) with no login session ===");
  const unauthorized = await createProduct({
    name: "Should Never Be Created",
    categoryId: glovesCategory.id,
  });
  logResult(
    "correctly blocked, nothing created",
    unauthorized.success === false,
    unauthorized.success ? "SECURITY ISSUE — this should not have succeeded" : unauthorized.error
  );

  // ===================================================
  // CLEANUP — archive every test product this script created
  // ===================================================
  console.log("\n=== Cleanup: archiving all test products created ===");
  for (const id of createdIds) {
    await _archiveProductInner(id);
  }
  console.log(`Archived ${createdIds.length} test product(s).`);
}

main()
  .catch((error) => {
    console.error("Test script error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });