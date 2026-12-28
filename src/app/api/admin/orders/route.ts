import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRoleApi } from "@/lib/auth-guards";

export async function GET(request: Request) {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const status = searchParams.get("status") || "";
  const paymentStatus = searchParams.get("paymentStatus") || "";
  const date = searchParams.get("date") || "";
  const format = searchParams.get("format") || "json";

  const where: Prisma.OrderWhereInput = {};
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { trackingCode: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q, mode: "insensitive" } },
    ];
  }
  if (status && Object.values(OrderStatus).includes(status as OrderStatus)) {
    where.status = status as OrderStatus;
  }
  if (
    paymentStatus &&
    Object.values(PaymentStatus).includes(paymentStatus as PaymentStatus)
  ) {
    where.paymentStatus = paymentStatus as PaymentStatus;
  }
  if (date) {
    where.deliveryDate = date;
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    take: 200,
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      emailOutbox: {
        select: { id: true, templateType: true, status: true, sentAt: true, lastError: true },
        orderBy: { createdAt: "desc" },
      },
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });

  if (format === "csv") {
    const csvEscape = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = [
      "OrderNumber",
      "TrackingCode",
      "Status",
      "PaymentStatus",
      "PaymentMethod",
      "DeliveryMethod",
      "DeliveryDate",
      "DeliverySlot",
      "CustomerName",
      "CustomerEmail",
      "CustomerPhone",
      "SubtotalVND",
      "DiscountVND",
      "ShippingVND",
      "TotalVND",
      "PaidVND",
      "CreatedAt",
    ].join(",");

    const lines = orders.map((o) =>
      [
        o.orderNumber,
        o.trackingCode,
        o.status,
        o.paymentStatus,
        o.paymentMethod,
        o.deliveryMethod,
        o.deliveryDate,
        o.deliverySlotLabel,
        o.customerName,
        o.customerEmail,
        o.customerPhone,
        o.subtotalVnd,
        o.discountVnd,
        o.shippingFeeVnd,
        o.totalVnd,
        o.paidAmountVnd,
        o.createdAt.toISOString(),
      ]
        .map(csvEscape)
        .join(",")
    );

    return new NextResponse([header, ...lines].join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="maison-de-cake-orders.csv"`,
      },
    });
  }

  return NextResponse.json({ orders });
}
