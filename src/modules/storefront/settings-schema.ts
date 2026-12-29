import { z } from "zod";

export const settingsSchema = z.object({
  store_name: z.string().trim().min(1, "Store name is required.").max(60),
  shipping_fee_enabled: z.boolean(),
  shipping_fee_amount: z.coerce
    .number({ message: "Shipping fee must be a number." })
    .int("Shipping fee must be a whole number.")
    .min(0, "Shipping fee cannot be negative.")
    .max(100000),
  business_name: z.string().trim().max(120).default(""),
  business_address: z.string().trim().max(300).default(""),
  business_phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9+()\-\s]*$/, "Phone may only contain digits, spaces, + ( ) -")
    .default(""),
  business_email: z
    .string()
    .trim()
    .max(120)
    .refine(
      (v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v),
      "Enter a valid business email.",
    )
    .default(""),
  business_hours: z.string().trim().max(120).default(""),
});
export type SettingsInput = z.infer<typeof settingsSchema>;
