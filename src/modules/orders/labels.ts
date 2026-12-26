/** Status wording shown to customers (the admin uses its own shorter labels). */
export const CUSTOMER_STATUS_LABEL: Record<string, string> = {
  pending_verification: "Order received, waiting for our confirmation call",
  unverified: "We could not reach you yet. We will try again",
  confirmed: "Confirmed by phone",
  submitted_to_supplier: "Being prepared for dispatch",
  dispatched: "On its way to you",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refused: "Refused on delivery",
  returned: "Returned",
};

export const karachiTime = (s: string) =>
  new Date(s).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });
