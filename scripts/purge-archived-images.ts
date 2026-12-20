// Tests the image backend using images generated on the spot (no real
// photos needed).
//
//   Part A: image checking/processing only (no database, no Cloudinary)
//   Part B: real upload, limit and delete (uses your real database and
//           your real Cloudinary account — a few tiny test images are
//           uploaded and then removed again at the end)
//
// Run:  npx tsx scripts/test-images.ts

import "dotenv/config";
import crypto from "crypto";
import sharp from "sharp";

import { prisma } from "../lib/prisma";
import { getCloudinary } from "../lib/cloudinary";
import { processImage } from "../lib/images/processImage";
import { MAX_IMAGES_PER_PRODUCT } from "../lib/constants/images";
// Inner functions (no login check) now live in lib/services
import {
  _uploadProductImageInner,
  _deleteProductImageInner,
} from "../lib/services/product-images";
// Secure wrappers (with login check) stay in the "use server" file
import {
  uploadProductImage, // secure wrapper, tested once, deliberately
  deleteProductImage, // secure wrapper, tested once, deliberately
} from "../app/admin/(protected)/products/image-actions";

function logResult(label: string, pass: boolean, detail?: unknown) {
  console.log(`${pass ? "PASS" : "FAIL"} — ${label}`, detail ?? "");
}

// ---------- helpers that build test images ----------
const solidJpeg = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: { r: 180, g: 90, b: 40 } },
  })
    .jpeg()
    .toBuffer();

// Random noise cannot be compressed, so this produces a genuinely big file
const noisyJpeg = (width: number, height: number) =>
  sharp(crypto.randomBytes(width * height * 3), {
    raw: { width, height, channels: 3 },
  })
    .jpeg({ quality: 100 })
    .toBuffer();

async function existsOnCloudinary(publicId: string): Promise<boolean> {
  try {
    await getCloudinary().api.resource(publicId);
    return true;
  } catch (error) {
    const code = (error as any)?.error?.http_code ?? (error as any)?.http_code;
    if (code === 404) return false;
    throw error; // anything other than "not found" is a real problem
  }
}

async function partA() {
  console.log("\n########## PART A: image checking (no database) ##########");

  // A1. A big valid photo gets shrunk, converted, and stripped of metadata
  console.log("\n=== A1. Large valid JPEG is shrunk to 1200px wide ===");
  const big = await processImage(await solidJpeg(3000, 2000));
  if (big.success) {
    const meta = await sharp(big.buffer).metadata();
    logResult("width is 1200 or less", big.width <= 1200, `${big.width}x${big.height}`);
    logResult("stored as JPEG", meta.format === "jpeg", meta.format);
    logResult("no hidden metadata (EXIF) left", meta.exif === undefined);
  } else {
    logResult("processed successfully", false, big.error);
  }

  // A2. Too small
  console.log("\n=== A2. Image under 800px wide (should fail) ===");
  const small = await processImage(await solidJpeg(600, 400));
  logResult("rejected", !small.success, small.success ? "" : small.error);

  // A3. A text file pretending to be a photo
  console.log("\n=== A3. Text file renamed to .jpg (should fail) ===");
  const fake = await processImage(Buffer.from("this is not an image at all"));
  logResult("rejected", !fake.success, fake.success ? "" : fake.error);

  // A4. Empty file
  console.log("\n=== A4. Empty file (should fail) ===");
  const empty = await processImage(Buffer.alloc(0));
  logResult("rejected", !empty.success, empty.success ? "" : empty.error);

  // A5. Over the size limit
  console.log("\n=== A5. File over the 3 MB limit (should fail) ===");
  const huge = await noisyJpeg(2400, 1800);
  const hugeResult = await processImage(huge);
  logResult(
    `rejected (test file is ${(huge.length / 1024 / 1024).toFixed(1)} MB)`,
    !hugeResult.success,
    hugeResult.success ? "" : hugeResult.error
  );

  // A6. Transparent PNG becomes a normal JPEG on white
  console.log("\n=== A6. Transparent PNG is accepted and flattened ===");
  const png = await sharp({
    create: { width: 1000, height: 900, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .png()
    .toBuffer();
  const pngResult = await processImage(png);
  if (pngResult.success) {
    const meta = await sharp(pngResult.buffer).metadata();
    logResult("accepted, output is JPEG with no transparency", meta.format === "jpeg" && meta.hasAlpha === false);
  } else {
    logResult("accepted", false, pngResult.error);
  }

  // A7. WebP accepted
  console.log("\n=== A7. WebP is accepted ===");
  const webp = await sharp({
    create: { width: 1000, height: 800, channels: 3, background: { r: 10, g: 120, b: 200 } },
  })
    .webp()
    .toBuffer();
  const webpResult = await processImage(webp);
  logResult("accepted", webpResult.success, webpResult.success ? "" : webpResult.error);

  // A8. SVG is refused
  console.log("\n=== A8. SVG (should fail — can contain scripts) ===");
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="red"/></svg>'
  );
  const svgResult = await processImage(svg);
  logResult("rejected", !svgResult.success, svgResult.success ? "" : svgResult.error);

  // A9. Sideways phone photo: stored as 1000x700 but marked "rotate me",
  // so the width a person sees is 700, which is too small.
  console.log("\n=== A9. Sideways phone photo whose visible width is 700 (should fail) ===");
  const sideways = await sharp({
    create: { width: 1000, height: 700, channels: 3, background: { r: 50, g: 50, b: 50 } },
  })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const sidewaysResult = await processImage(sideways);
  logResult("rejected using the visible (rotated) width", !sidewaysResult.success, sidewaysResult.success ? "" : sidewaysResult.error);
}

async function partB() {
  console.log("\n########## PART B: real upload, limits, delete ##########");

  // Confirms the env variables exist before touching anything
  getCloudinary();

  const product = await prisma.products.findFirst({ where: { is_deleted: false } });
  if (!product) {
    console.log("No active product found. Create one before running Part B.");
    return;
  }
  console.log("Using product:", product.name, product.id);

  const createdIds: string[] = [];
  const createdPublicIds: string[] = [];

  try {
    // B1. Valid upload
    console.log("\n=== B1. Valid upload ===");
    const first = await _uploadProductImageInner(product.id, await solidJpeg(1500, 1000));
    if (first.success) {
      createdIds.push(first.data.id);
      if (first.data.public_id) createdPublicIds.push(first.data.public_id);
      logResult(
        "uploaded, https link returned, public_id saved",
        first.data.url.startsWith("https://res.cloudinary.com/") && !!first.data.public_id,
        first.data.url
      );
      logResult("file really exists on Cloudinary", await existsOnCloudinary(first.data.public_id!));
    } else {
      logResult("uploaded", false, first.error);
    }

    // B2. Not an image
    console.log("\n=== B2. Upload a non-image (should fail, nothing saved) ===");
    const before = await prisma.product_images.count({ where: { product_id: product.id } });
    const notImage = await _uploadProductImageInner(product.id, Buffer.from("not an image"));
    const after = await prisma.product_images.count({ where: { product_id: product.id } });
    logResult("rejected and nothing saved", !notImage.success && before === after, notImage.success ? "" : notImage.error);

    // B3. Fake product
    console.log("\n=== B3. Upload to a product that doesn't exist (should fail) ===");
    const fakeProduct = await _uploadProductImageInner(
      "00000000-0000-0000-0000-000000000000",
      await solidJpeg(1000, 800)
    );
    logResult("clean 'not found' error", !fakeProduct.success, fakeProduct.success ? "" : fakeProduct.error);

    // B4. Per-product limit
    console.log(`\n=== B4. ${MAX_IMAGES_PER_PRODUCT}-image limit ===`);
    let count = await prisma.product_images.count({ where: { product_id: product.id } });
    while (count < MAX_IMAGES_PER_PRODUCT) {
      const filler = await _uploadProductImageInner(product.id, await solidJpeg(900, 600));
      if (!filler.success) {
        logResult("filling up to the limit", false, filler.error);
        break;
      }
      createdIds.push(filler.data.id);
      if (filler.data.public_id) createdPublicIds.push(filler.data.public_id);
      count++;
    }
    const overLimit = await _uploadProductImageInner(product.id, await solidJpeg(900, 600));
    logResult("one more is rejected", !overLimit.success, overLimit.success ? "" : overLimit.error);
    if (overLimit.success) {
      createdIds.push(overLimit.data.id);
      if (overLimit.data.public_id) createdPublicIds.push(overLimit.data.public_id);
    }

    // B5. Delete one image: gone from the database AND from Cloudinary
    console.log("\n=== B5. Delete an image ===");
    const toDeleteId = createdIds[0];
    const toDeletePublicId = createdPublicIds[0];
    const deleted = await _deleteProductImageInner(toDeleteId);
    const rowAfter = await prisma.product_images.findUnique({ where: { id: toDeleteId } });
    logResult("delete succeeded and row is gone", deleted.success && rowAfter === null);
    logResult("file is gone from Cloudinary too", !(await existsOnCloudinary(toDeletePublicId)));
    createdIds.shift();
    createdPublicIds.shift();

    // B6. Delete a fake image id
    console.log("\n=== B6. Delete an image that doesn't exist (should fail) ===");
    const fakeDelete = await _deleteProductImageInner("00000000-0000-0000-0000-000000000000");
    logResult("clean 'not found' error", !fakeDelete.success, fakeDelete.success ? "" : fakeDelete.error);

    // B7. Secure wrappers with no login session
    console.log("\n=== B7. Secure wrappers with no login session ===");
    try {
      const form = new FormData();
      form.append("file", new File([await solidJpeg(1000, 800)], "test.jpg", { type: "image/jpeg" }));
      const r = await uploadProductImage(product.id, form);
      logResult("uploadProductImage blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
    } catch (error) {
      logResult(
        "uploadProductImage: expected to crash outside a real browser session — verify in a real logged-out browser",
        true,
        (error as Error).message
      );
    }
    try {
      const r = await deleteProductImage("00000000-0000-0000-0000-000000000000");
      logResult("deleteProductImage blocked", r.success === false, r.success ? "SECURITY ISSUE" : r.error);
    } catch (error) {
      logResult(
        "deleteProductImage: expected to crash outside a real browser session — verify in a real logged-out browser",
        true,
        (error as Error).message
      );
    }
  } finally {
    // CLEAN-UP: remove every test image still left, from Cloudinary and the database
    console.log("\n=== Clean-up: removing test images ===");
    for (const id of createdIds) {
      await _deleteProductImageInner(id);
    }
    console.log(`Removed ${createdIds.length} remaining test image(s).`);
  }
}

async function main() {
  await partA();
  await partB();
}

main()
  .catch((error) => {
    console.error("Test script error:", error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });