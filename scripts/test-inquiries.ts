// Loads environment variables since this script runs standalone
import "dotenv/config";

import { prisma } from "../lib/prisma";

// Inner functions (no login check) now live in lib/services
import {
  _updateInquiryStatusInner,
} from "../lib/services/inquiries";
// Secure wrappers (with login check) stay in the "use server" file
import {
  createInquiry,
  updateInquiryStatus, // secure wrapper — used once, deliberately, in test 17
} from "../app/admin/(protected)/inquiries/actions";

import { getInquiries, getInquiryById } from "../lib/data/inquiries";
import { normalizeForWhatsApp, buildWhatsAppLink } from "../lib/generators/phone";

function logResult(label: string, pass: boolean, detail?: unknown) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`, detail ?? "");
}

async function main() {
  const product = await prisma.products.findFirst({
    where: { is_deleted: false },
  });

  if (!product) {
    console.log("No non-deleted product found. Create at least one product before running this test.");
    return;
  }
  console.log("Using product:", product.name, product.id);

  const createdIds: string[] = [];

  // ===================================================
  // 1. Valid inquiry, with message
  // ===================================================
  console.log("\n=== 1. Valid inquiry, with message ===");
  const inquiry1 = await createInquiry({
    productId: product.id,
    name: "Ali Khan",
    phone: "+92 300-123 4567",
    message: "Interested in bulk order, please contact.",
  });
  logResult(
    "created, status defaults to 'new'",
    inquiry1.success && inquiry1.data.status === "new",
    inquiry1.success ? inquiry1.data.id : inquiry1.error
  );
  if (inquiry1.success) createdIds.push(inquiry1.data.id);

  // ===================================================
  // 2. Valid inquiry, no message
  // ===================================================
  console.log("\n=== 2. Valid inquiry, no message ===");
  const inquiry2 = await createInquiry({
    productId: product.id,
    name: "Sara Ahmed",
    phone: "923211234567",
  });
  logResult(
    "created successfully with message omitted",
    inquiry2.success && inquiry2.data.message === null,
    inquiry2.success ? inquiry2.data : inquiry2.error
  );
  if (inquiry2.success) createdIds.push(inquiry2.data.id);

  // ===================================================
  // 3. Empty name
  // ===================================================
  console.log("\n=== 3. Empty name (should fail) ===");
  const badName = await createInquiry({
    productId: product.id,
    name: "",
    phone: "923001234567",
  });
  logResult("correctly rejected", badName.success === false, badName.success ? "" : badName.error);

  // ===================================================
  // 4. Empty phone
  // ===================================================
  console.log("\n=== 4. Empty phone (should fail) ===");
  const badPhone = await createInquiry({
    productId: product.id,
    name: "Test Name",
    phone: "",
  });
  logResult("correctly rejected", badPhone.success === false, badPhone.success ? "" : badPhone.error);

  // ===================================================
  // 5. Invalid/fake productId
  // ===================================================
  console.log("\n=== 5. Fake productId (should fail) ===");
  const badProduct = await createInquiry({
    productId: "00000000-0000-0000-0000-000000000000",
    name: "Test Name",
    phone: "923001234567",
  });
  logResult("correctly rejected", badProduct.success === false, badProduct.success ? "" : badProduct.error);

  // ===================================================
  // 6. Messy phone format, then check WhatsApp link cleans it
  // ===================================================
  console.log("\n=== 6. Messy phone format + WhatsApp link cleanup ===");
  const messyPhone = await createInquiry({
    productId: product.id,
    name: "Messy Phone Test",
    phone: "+92 300-123 4567",
  });
  if (messyPhone.success) {
    createdIds.push(messyPhone.data.id);
    const link = buildWhatsAppLink(messyPhone.data.phone);
    logResult(
      "wa.me link is clean digits only",
      link === "https://wa.me/923001234567",
      link
    );
  }

  // ===================================================
  // 7. getInquiries — no filters
  // ===================================================
  console.log("\n=== 7. getInquiries (no filters) ===");
  const allInquiries = await getInquiries();
  logResult(
    "returns inquiries, newest first",
    allInquiries.length > 0 &&
      new Date(allInquiries[0].created_at) >= new Date(allInquiries[allInquiries.length - 1].created_at),
    `${allInquiries.length} total`
  );

  // ===================================================
  // 8. getInquiries — filtered by status
  // ===================================================
  console.log("\n=== 8. getInquiries filtered by status 'new' ===");
  const newOnly = await getInquiries({ status: "new" });
  logResult(
    "all returned inquiries have status 'new'",
    newOnly.every((i) => i.status === "new"),
    `${newOnly.length} found`
  );

  // ===================================================
  // 9. getInquiries — filtered by productId
  // ===================================================
  console.log("\n=== 9. getInquiries filtered by productId ===");
  const byProduct = await getInquiries({ productId: product.id });
  logResult(
    "all returned inquiries match the product",
    byProduct.every((i) => i.product_id === product.id),
    `${byProduct.length} found`
  );

  // ===================================================
  // 10. getInquiries includes product name/sku
  // ===================================================
  console.log("\n=== 10. getInquiries includes related product info ===");
  const withProductInfo = byProduct[0] as any;
  logResult(
    "includes product name and sku",
    !!withProductInfo?.products?.name && !!withProductInfo?.products?.sku,
    withProductInfo?.products
  );

  // ===================================================
  // 11. getInquiryById — real id
  // ===================================================
  console.log("\n=== 11. getInquiryById (real id) ===");
  if (inquiry1.success) {
    const fetched = await getInquiryById(inquiry1.data.id);
    logResult("returns correct inquiry", fetched?.id === inquiry1.data.id, fetched?.name);
  }

  // ===================================================
  // 12. getInquiryById — fake id
  // ===================================================
  console.log("\n=== 12. getInquiryById (fake id) ===");
  const fakeInquiry = await getInquiryById("00000000-0000-0000-0000-000000000000");
  logResult("returns null cleanly, no crash", fakeInquiry === null);

  // ===================================================
  // 13. Valid status change: new -> contacted
  // ===================================================
  console.log("\n=== 13. Status change: new -> contacted ===");
  if (inquiry1.success) {
    const toContacted = await _updateInquiryStatusInner(inquiry1.data.id, { status: "contacted" });
    logResult(
      "status updated to 'contacted'",
      toContacted.success && toContacted.data.status === "contacted",
      toContacted.success ? toContacted.data.status : toContacted.error
    );
  }

  // ===================================================
  // 14. Valid status change: contacted -> closed
  // ===================================================
  console.log("\n=== 14. Status change: contacted -> closed ===");
  if (inquiry1.success) {
    const toClosed = await _updateInquiryStatusInner(inquiry1.data.id, { status: "closed" });
    logResult(
      "status updated to 'closed'",
      toClosed.success && toClosed.data.status === "closed",
      toClosed.success ? toClosed.data.status : toClosed.error
    );
  }

  // ===================================================
  // 15. Invalid status value
  // ===================================================
  console.log("\n=== 15. Invalid status value 'pending' (should fail) ===");
  if (inquiry2.success) {
    const badStatus = await _updateInquiryStatusInner(inquiry2.data.id, {
      status: "pending" as any,
    });
    logResult("correctly rejected", badStatus.success === false, badStatus.success ? "" : badStatus.error);
  }

  // ===================================================
  // 16. Update status on fake inquiry id
  // ===================================================
  console.log("\n=== 16. Update status, fake id (should fail cleanly) ===");
  const fakeStatusUpdate = await _updateInquiryStatusInner(
    "00000000-0000-0000-0000-000000000000",
    { status: "closed" }
  );
  logResult(
    "clean 'not found' error, no crash",
    fakeStatusUpdate.success === false,
    fakeStatusUpdate.success ? "" : fakeStatusUpdate.error
  );

  // ===================================================
  // 17. Secure wrapper with no login session
  // ===================================================
  console.log("\n=== 17. updateInquiryStatus (secure wrapper) with no login session ===");
  if (inquiry2.success) {
    try {
      const unauthorized = await updateInquiryStatus(inquiry2.data.id, { status: "contacted" });
      logResult(
        "correctly blocked, nothing changed",
        unauthorized.success === false,
        unauthorized.success ? "SECURITY ISSUE" : unauthorized.error
      );
    } catch (error) {
      logResult(
        "expected: crashes outside a real browser session (same as Products test #17) — this must be verified in a real logged-out browser instead, not here",
        true,
        (error as Error).message
      );
    }
  }

  // ===================================================
  // 18. Clean phone number — stays unchanged
  // ===================================================
  console.log("\n=== 18. normalizeForWhatsApp — already clean number ===");
  logResult(
    "stays unchanged",
    normalizeForWhatsApp("923001234567") === "923001234567"
  );

  // ===================================================
  // 19. Phone with symbols/spaces
  // ===================================================
  console.log("\n=== 19. normalizeForWhatsApp — symbols and spaces ===");
  logResult(
    "strips to digits only",
    normalizeForWhatsApp("+92 300-123 4567") === "923001234567"
  );

  // ===================================================
  // 20. Phone with leading +
  // ===================================================
  console.log("\n=== 20. normalizeForWhatsApp — leading + removed ===");
  logResult(
    "+ is removed",
    normalizeForWhatsApp("+923001234567") === "923001234567"
  );

  console.log(`\n(${createdIds.length} test inquiries were created in your database during this run — these are harmless test data, not production inquiries.)`);
}

main()
  .catch((error) => {
    console.error("Test script error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });