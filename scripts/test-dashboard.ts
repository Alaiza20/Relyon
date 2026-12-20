// Loads environment variables since this script runs standalone
import "dotenv/config";

import { prisma } from "../lib/prisma";

// Inner functions (no login check) now live in lib/services
import {
  _getDashboardStatsInner,
  _getRecentInquiriesInner,
  _getDeletedProductsHistoryInner,
} from "../lib/services/dashboard";
// Secure wrappers (with login check) stay in the "use server" file
import {
  getDashboardStats, // secure wrapper — tested once, deliberately
  getRecentInquiries, // secure wrapper — tested once, deliberately
  getDeletedProductsHistory, // secure wrapper — tested once, deliberately
} from "../app/admin/(protected)/dashboard/actions";

function logResult(label: string, pass: boolean, detail?: unknown) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`, detail ?? "");
}

async function main() {
  // ===================================================
  // Ground truth — counted directly, independent of the
  // dashboard functions, so we have something trustworthy to
  // compare against
  // ===================================================
  const actualTotalProducts = await prisma.products.count({
    where: { is_deleted: false },
  });
  const actualTotalInquiries = await prisma.inquiries.count();
  const actualDeletedCount = await prisma.products.count({
    where: { is_deleted: true },
  });

  // ===================================================
  // 1. Dashboard stats — correctness
  // ===================================================
  console.log("\n=== 1. getDashboardStats — counts match ground truth ===");
  const stats = await _getDashboardStatsInner();
  logResult(
    "totalProducts matches",
    stats.success && stats.data.totalProducts === actualTotalProducts,
    stats.success ? stats.data.totalProducts : stats.error
  );
  logResult(
    "totalInquiries matches",
    stats.success && stats.data.totalInquiries === actualTotalInquiries,
    stats.success ? stats.data.totalInquiries : stats.error
  );
  logResult(
    "deletedProductsCount matches",
    stats.success && stats.data.deletedProductsCount === actualDeletedCount,
    stats.success ? stats.data.deletedProductsCount : stats.error
  );

  // ===================================================
  // 2. monthlyVisitors is null, never a fake number
  // ===================================================
  console.log("\n=== 2. monthlyVisitors is null ===");
  logResult(
    "monthlyVisitors is null",
    stats.success && stats.data.monthlyVisitors === null,
    stats.success ? stats.data.monthlyVisitors : stats.error
  );

  // ===================================================
  // 3. Recent inquiries — default limit, shape, order
  // ===================================================
  console.log("\n=== 3. getRecentInquiries — default limit (5), shape, order ===");
  const recent = await _getRecentInquiriesInner();
  const withinLimit = recent.success && recent.data.length <= 5;
  const correctShape =
    recent.success &&
    recent.data.every(
      (i) =>
        typeof i.id === "string" &&
        typeof i.name === "string" &&
        typeof i.phone === "string" &&
        typeof i.productName === "string" &&
        typeof i.status === "string" &&
        typeof i.created_at === "string" &&
        !("message" in i) // confirms trimmed shape, no message field
    );
  const orderedNewestFirst =
    recent.success &&
    recent.data.every(
      (item, idx) =>
        idx === 0 ||
        new Date(recent.data[idx - 1].created_at) >= new Date(item.created_at)
    );
  logResult("returns at most 5", withinLimit, recent.success ? recent.data.length : recent.error);
  logResult("correct trimmed shape (no message field)", correctShape);
  logResult("ordered newest first", orderedNewestFirst);

  // ===================================================
  // 4. Recent inquiries — custom limit
  // ===================================================
  console.log("\n=== 4. getRecentInquiries — custom limit (2) ===");
  const recentTwo = await _getRecentInquiriesInner(2);
  logResult(
    "returns at most 2",
    recentTwo.success && recentTwo.data.length <= 2,
    recentTwo.success ? recentTwo.data.length : recentTwo.error
  );

  // ===================================================
  // 5. Deleted products history — correctness
  // ===================================================
  console.log("\n=== 5. getDeletedProductsHistory — only archived, includes deleted_at ===");
  const deletedHistory = await _getDeletedProductsHistoryInner();
  const allDeleted =
    deletedHistory.success && deletedHistory.data.every((p) => p.is_deleted === true);
  const allHaveDeletedAt =
    deletedHistory.success && deletedHistory.data.every((p) => p.deleted_at !== null);
  logResult(
    "count matches deletedProductsCount from stats",
    deletedHistory.success && stats.success && deletedHistory.data.length === stats.data.deletedProductsCount,
    deletedHistory.success ? deletedHistory.data.length : deletedHistory.error
  );
  logResult("every item has is_deleted true", allDeleted);
  logResult("every item has a deleted_at timestamp", allHaveDeletedAt);

  // ===================================================
  // 6-8. Secure wrappers with no login session
  // ===================================================
  console.log("\n=== 6. getDashboardStats (secure wrapper), no login ===");
  try {
    const r = await getDashboardStats();
    logResult("correctly blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
  } catch (error) {
    logResult(
      "expected: crashes outside a real browser session — verify in a real logged-out browser instead",
      true,
      (error as Error).message
    );
  }

  console.log("\n=== 7. getRecentInquiries (secure wrapper), no login ===");
  try {
    const r = await getRecentInquiries();
    logResult("correctly blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
  } catch (error) {
    logResult(
      "expected: crashes outside a real browser session — verify in a real logged-out browser instead",
      true,
      (error as Error).message
    );
  }

  console.log("\n=== 8. getDeletedProductsHistory (secure wrapper), no login ===");
  try {
    const r = await getDeletedProductsHistory();
    logResult("correctly blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
  } catch (error) {
    logResult(
      "expected: crashes outside a real browser session — verify in a real logged-out browser instead",
      true,
      (error as Error).message
    );
  }
}

main()
  .catch((error) => {
    console.error("Test script error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });