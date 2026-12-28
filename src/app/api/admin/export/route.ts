import { NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth-guards";
import { generateExcelWorkbook, type ExcelReportType } from "@/lib/excel-export";

const VALID_TYPES: ExcelReportType[] = [
  "products",
  "orders",
  "customers",
  "revenue",
  "loyalty",
];

export async function GET(request: Request) {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const type = (searchParams.get("type") || "orders") as ExcelReportType;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!VALID_TYPES.includes(type)) {
    return NextResponse.json(
      { error: "Invalid export type. Allowed: products, orders, customers, revenue, loyalty." },
      { status: 400 }
    );
  }

  const { buffer, filename } = await generateExcelWorkbook({ type, from, to });

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
