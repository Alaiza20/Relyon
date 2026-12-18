// The pre-filled default specification values, per category.
// Keyed by the category's slug (stable, matches categories.slug),
// not its display name, so this doesn't break if a category's name
// is ever edited.
//
// This is intentionally a simple hardcoded object, not a database
// table — there are only 2 categories, this is not expected to grow
// into a general-purpose system, and keeping it in code (rather than
// a 6th database table) matches the project's consistent preference
// for avoiding unnecessary complexity.
//
// To add a 3rd category later: add one more entry here.

export type SpecificationDefaults = {
  material: string;
  size: string;
  quality: string;
  stitching: string;
  closure: string;
};

export const SPECIFICATION_DEFAULTS: Record<string, SpecificationDefaults> = {
  gloves: {
    material: "Premium Leather",
    size: "S / M / L / XL",
    quality: "High Quality",
    stitching: "Machine Stitch",
    closure: "Velcro Strap",
  },
  jackets: {
    material: "Genuine Leather",
    size: "S / M / L / XL",
    quality: "Heavy Duty",
    stitching: "Double Machine Stitch",
    closure: "Zipper",
  },
};

// Fallback used if a category slug has no matching defaults (e.g. a
// future 3rd category that hasn't had defaults configured yet) —
// returns blank fields rather than crashing, so the form still works.
const FALLBACK_DEFAULTS: SpecificationDefaults = {
  material: "",
  size: "",
  quality: "",
  stitching: "",
  closure: "",
};

export function getDefaultsForCategory(
  categorySlug: string
): SpecificationDefaults {
  return SPECIFICATION_DEFAULTS[categorySlug] ?? FALLBACK_DEFAULTS;
}