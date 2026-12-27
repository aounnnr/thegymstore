import type { OrderStatus } from "@/modules/orders/admin-repository";

const TONE: Record<OrderStatus, string> = {
  pending_verification: "bg-[#472a00] text-[#ffddb8]",
  unverified: "bg-[#472a00] text-[#ffddb8]",
  confirmed: "bg-[#00363c] text-[#93f1fe]",
  submitted_to_supplier: "bg-[#00363c] text-[#93f1fe]",
  dispatched: "bg-[#00363c] text-[#93f1fe]",
  delivered: "bg-[#003915] text-[#6bff8f]",
  cancelled: "bg-[#68000a] text-[#ffdad7]",
  refused: "bg-[#68000a] text-[#ffdad7]",
  returned: "bg-[#242426] text-[#a1a1aa]",
};

export function StatusPill({
  status,
  label,
}: {
  status: OrderStatus;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
