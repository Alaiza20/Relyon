// zod — validates incoming data before it ever touches the database
import { z } from "zod";

export const createInquirySchema = z.object({
  productId: z.string().uuid("Invalid product."),
  name: z.string().trim().min(1, "Name is required."),
  phone: z.string().trim().min(1, "Phone number is required."),
  // message is intentionally optional — a customer may just want to
  // be contacted, with nothing further to add
  message: z.string().trim().optional(),
});

export const updateInquiryStatusSchema = z.object({
  status: z.enum(["new", "contacted", "closed"], {
    message: "Status must be new, contacted, or closed.",
  }),
});