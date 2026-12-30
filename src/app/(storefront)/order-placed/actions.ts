"use server";

import { clientIp } from "@/lib/request-ip";
import { rateLimit } from "@/modules/orders/customer-repository";
import { saveSurvey, SURVEY_SOURCES } from "@/modules/ops/repository";

export type SurveyState = { error?: string; ok?: string };

export async function surveyAction(
  _p: SurveyState,
  fd: FormData,
): Promise<SurveyState> {
  const order = String(fd.get("order") ?? "");
  const source = String(fd.get("source") ?? "");
  const comment =
    String(fd.get("comment") ?? "")
      .trim()
      .slice(0, 300) || null;
  if (!/^GS-\d{3,9}$/.test(order)) return { error: "Missing order number." };
  if (!(source in SURVEY_SOURCES))
    return { error: "Please choose one option." };
  try {
    if (!(await rateLimit(`survey:${await clientIp()}`, 3600, 10)))
      return { error: "Too many attempts. Please try again later." };
    await saveSurvey(order, source as keyof typeof SURVEY_SOURCES, comment);
    return { ok: "Thank you, that really helps us." };
  } catch {
    return { error: "Something went wrong. Please try again." };
  }
}
