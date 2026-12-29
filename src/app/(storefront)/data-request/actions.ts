"use server";

import { clientIp } from "@/lib/request-ip";
import { normalizePkPhone } from "@/lib/phone";
import { rateLimit } from "@/modules/orders/customer-repository";
import { createDataRequest } from "@/modules/ops/repository";
import { dataRequestSchema, firstIssue } from "@/modules/ops/schemas";

export type RequestState = { error?: string; ok?: string };

export async function dataRequestAction(
  _p: RequestState,
  fd: FormData,
): Promise<RequestState> {
  const parsed = dataRequestSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const phone = normalizePkPhone(parsed.data.phone);
  if (!phone) return { error: "Enter the mobile number you ordered with." };
  try {
    if (!(await rateLimit(`datareq:${await clientIp()}`, 3600, 5)))
      return { error: "Too many requests. Please try again later." };
    await createDataRequest({ ...parsed.data, phone });
    return {
      ok: "Request received. We will phone you on that number to confirm it is you before we act on it.",
    };
  } catch {
    return { error: "Something went wrong. Please try again." };
  }
}
