// Server-side check and clean-up of an uploaded image, using "sharp",
// a free, widely used image library.
//
// The admin's browser also shrinks photos, but browser checks can be
// bypassed, so the server never trusts them. This function re-checks
// everything from scratch using the real file contents.

import sharp, { type Metadata } from "sharp";
import {
  ALLOWED_INPUT_FORMATS,
  JPEG_QUALITY,
  MAX_IMAGE_WIDTH,
  MAX_UPLOAD_BYTES,
  MIN_IMAGE_WIDTH,
} from "../constants/images";   

export type ProcessImageResult =
  | { success: true; buffer: Buffer; width: number; height: number; bytes: number }
  | { success: false; error: string };

const fail = (error: string): ProcessImageResult => ({ success: false, error });

// Refuses absurdly large pictures (in pixels) that could use up the
// server's memory. 50 million pixels is above any normal phone photo.
const MAX_INPUT_PIXELS = 50_000_000;

export async function processImage(input: Buffer): Promise<ProcessImageResult> {
  // 1. Basic size checks, before doing any real work
  if (!input || input.length === 0) {
    return fail("The file is empty.");
  }
  if (input.length > MAX_UPLOAD_BYTES) {
    return fail(
      `Image is too large. Maximum size is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`
    );
  }

  // 2. Read what the file REALLY is. This looks at the file's contents,
  // not its name, so a text file renamed to "photo.jpg" fails here.
  let metadata: Metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    return fail("This file is not a valid image.");
  }

  if (!metadata.format || !ALLOWED_INPUT_FORMATS.includes(metadata.format)) {
    return fail("Image must be JPG, PNG or WebP.");
  }
  if (!metadata.width || !metadata.height) {
    return fail("Could not read the image size.");
  }

  // 3. Minimum width. Phones often save a portrait photo as a sideways
  // picture plus a "rotate me" note (EXIF orientation 5-8). The width a
  // person actually sees is then the stored height, so we account for it.
  const isSideways = metadata.orientation !== undefined && metadata.orientation >= 5;
  const visibleWidth = isSideways ? metadata.height : metadata.width;
  if (visibleWidth < MIN_IMAGE_WIDTH) {
    return fail(`Image is too small. It must be at least ${MIN_IMAGE_WIDTH}px wide.`);
  }

  // 4. Produce the final image
  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // apply the phone's rotation note, so the picture is upright
      .flatten({ background: "#ffffff" }) // transparent areas (PNG/WebP) become white
      .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true }) // shrink only, never enlarge
      .jpeg({ quality: JPEG_QUALITY, mozjpeg: true }) // always store as JPEG
      .toBuffer({ resolveWithObject: true });

    // sharp removes hidden data (camera details, GPS location) from the
    // output by default, because we never ask it to keep metadata.

    return {
      success: true,
      buffer: data,
      width: info.width,
      height: info.height,
      bytes: info.size,
    };
  } catch {
    return fail("This image could not be processed. Try a different file.");
  }
}