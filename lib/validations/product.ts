// zod — a validation library. We define what a "valid" product
// input looks like once, here, and it checks incoming data against
// those rules, giving back a clear error message if something's
// wrong — before any database call is attempted.
import { z } from "zod";

const SPEC_FIELDS = {
  material: z.string().trim().optional(),
  size: z.string().trim().optional(),
  quality: z.string().trim().optional(),
  stitching: z.string().trim().optional(),
  closure: z.string().trim().optional(),
};

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, "Product name is required."),
    categoryId: z.string().uuid("Invalid category."),
    description: z.string().trim().optional(),
    ...SPEC_FIELDS,
    inStock: z.boolean().optional().default(true),
    bestSeller: z.boolean().optional().default(false),
    onSale: z.boolean().optional().default(false),
    salePercentage: z
      .union([z.literal(15), z.literal(20), z.literal(25), z.literal(30), z.literal(40), z.literal(45), z.literal(50), z.literal(55), z.literal(60)])
      .nullable()
      .optional(),
  })
  .refine(
    (data) => {
      if (data.onSale && !data.salePercentage) return false;
      return true;
    },
    {
      message: "Select a sale percentage when Sale is turned on.",
      path: ["salePercentage"],
    }
  );

export const updateProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required.").optional(),
  categoryId: z.string().uuid("Invalid category.").optional(),
  description: z.string().trim().optional(),
  ...SPEC_FIELDS,
  inStock: z.boolean().optional(),
  bestSeller: z.boolean().optional(),
  onSale: z.boolean().optional(),
  salePercentage: z
    .union([z.literal(15), z.literal(20), z.literal(25), z.literal(30), z.literal(40), z.literal(45), z.literal(50), z.literal(55), z.literal(60)])
    .nullable()
    .optional(),
});