import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin/auth";
import { listOrders } from "@/modules/orders/admin-repository";

// CSV of the latest 200 orders (same list as the Orders screen). Admin only.
export async function GET() {
  if (!(await isAdmin())) return new NextResponse("Not found", { status: 404 });
  const rows = await listOrders({});
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    "order_number,placed_at,customer,phone,city,total_pkr,status",
    ...rows.map((o) =>
      [
        o.order_number,
        o.created_at,
        o.customer_name,
        o.customer_phone,
        o.city,
        o.total,
        o.status,
      ]
        .map(esc)
        .join(","),
    ),
  ].join("\n");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="orders.csv"',
      "cache-control": "no-store",
    },
  });
}
