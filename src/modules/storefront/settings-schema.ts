import { z } from "zod";

export const settingsSchema = z.object({
  store_name: z.string().trim().min(1, "Store name is required.").max(60),
  shipping_fee_enabled: z.boolean(),
  shipping_fee_amount: z.coerce
    .number({ message: "Shipping fee must be a number." })
    .int("Shipping fee must be a whole number.")
    .min(0, "Shipping fee cannot be negative.")
    .max(100000),
});
export type SettingsInput = z.infer<typeof settingsSchema>;
