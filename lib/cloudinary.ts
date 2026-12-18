// The one shared Cloudinary connection for the whole project.
//
// Cloudinary is the outside service that stores product photos. To
// use it, our server proves who it is with three values kept in .env:
//   CLOUDINARY_CLOUD_NAME  - the address of our storage
//   CLOUDINARY_API_KEY     - like a username
//   CLOUDINARY_API_SECRET  - like a password (never share or commit it)
//
// These are server-only. They must NEVER start with NEXT_PUBLIC_,
// because that prefix would send them to every visitor's browser.

import { v2 as cloudinary } from "cloudinary";

let configured = false;

// Configures Cloudinary the first time it's needed, then reuses it.
// We check here (when an upload is attempted) instead of when the file
// is first loaded, so a missing variable can't break unrelated pages or
// the website build — it only affects image features.
export function getCloudinary() {
  if (!configured) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error(
        "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env."
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true, // always give back https:// links
    });
    configured = true;
  }
  return cloudinary;
}