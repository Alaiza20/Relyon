// All image rules live here as named values, so changing a rule later
// means editing one line, not hunting through the code.

// Most images one product can have
export const MAX_IMAGES_PER_PRODUCT = 6;

// Smaller than this is rejected (it would look blurry on the site).
// We can shrink a photo without losing quality, but we cannot enlarge
// one, so this stays a rejection rule, not something we convert.
export const MIN_IMAGE_WIDTH = 800;

// Anything wider is shrunk down to this width before storing
export const MAX_IMAGE_WIDTH = 1200;

// Largest file the server will accept. The admin's browser is expected
// to shrink photos well below this first (about 500 KB). This stays
// under Vercel's 4.5 MB limit on what a server function can receive.
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

// Quality of the stored JPEG (0-100). 80 is a good balance of looks vs size.
export const JPEG_QUALITY = 80;

// File types we accept as input. Everything is stored as JPEG.
// SVG is deliberately NOT allowed, because SVG files can contain scripts.
export const ALLOWED_INPUT_FORMATS: string[] = ["jpeg", "png", "webp"];

// Folder inside Cloudinary where product photos are kept
export const CLOUDINARY_FOLDER = "relyon/products";