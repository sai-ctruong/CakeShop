import ExcelJS from "exceljs";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "./prisma";

export type ExcelReportType =
  | "products"
  | "orders"
  | "customers"
  | "revenue"
  | "loyalty";

const VND_FORMAT = '#,##0"đ"';
const DATE_FORMAT = "dd/mm/yyyy";
const DATETIME_FORMAT = "dd/mm/yyyy hh:mm";

function styleSheetHeader(
  ws: ExcelJS.Worksheet,
  title: string,
  subtitle: string,
  colCount: number
) {
  ws.mergeCells(1, 1, 1, colCount);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `MAISON DE CAKE — ${title.toUpperCase()}`;
  titleCell.font = { name: "Arial", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD94B75" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 30;

  ws.mergeCells(2, 1, 2, colCount);
  const subCell = ws.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF6B6670" } };
  subCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFFFF0F4" },
  };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(2).height = 20;

  ws.addRow([]); // row 3 spacer
}

function styleTableHeaders(ws: ExcelJS.Worksheet, headerRowNum: number) {
  const row = ws.getRow(headerRowNum);
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF29252A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF5B8C8" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFD94B75" } },
      bottom: { style: "medium", color: { argb: "FFD94B75" } },
      left: { style: "thin", color: { argb: "FFEFE5E8" } },
      right: { style: "thin", color: { argb: "FFEFE5E8" } },
    };
  });
}

function styleTotalRow(ws: ExcelJS.Worksheet, row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF29252A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFF0F4" },
    };
    cell.border = {
      top: { style: "medium", color: { argb: "FFD94B75" } },
      bottom: { style: "double", color: { argb: "FFD94B75" } },
    };
  });
}

function setAutoColumnWidths(ws: ExcelJS.Worksheet, minWidths: number[]) {
  ws.columns.forEach((col, i) => {
    let maxLen = minWidths[i] ?? 14;
    col.eachCell?.({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber <= 2) return;
      const val = cell.value === null || cell.value === undefined ? "" : String(cell.value);
      maxLen = Math.max(maxLen, Math.min(44, val.length + 4));
    });
    col.width = maxLen;
  });
}

function parseDateBounds(from?: string | null, to?: string | null) {
  const fromDate = from && /^\d{4}-\d{2}-\d{2}$/.test(from)
    ? new Date(`${from}T00:00:00+07:00`)
    : undefined;
  const toDate = to && /^\d{4}-\d{2}-\d{2}$/.test(to)
    ? new Date(`${to}T23:59:59+07:00`)
    : undefined;
  return { fromDate, toDate };
}

export async function generateExcelWorkbook(params: {
  type: ExcelReportType;
  from?: string | null;
  to?: string | null;
}): Promise<{ buffer: Buffer; filename: string }> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "MAISON DE CAKE";
  wb.created = new Date();

  const { fromDate, toDate } = parseDateBounds(params.from, params.to);
  const dateRangeLabel =
    params.from || params.to
      ? `Khoảng thời gian: ${params.from || "Đầu"} → ${params.to || "Hiện tại"}`
      : `Ngày xuất báo cáo: ${new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`;

  // 1. PRODUCTS REPORT
  if (params.type === "products") {
    const ws = wb.addWorksheet("Danh sách sản phẩm");
    const headers = [
      "STT",
      "Mã bánh",
      "Tên bánh (VI)",
      "Tên bánh (EN)",
      "Danh mục",
      "Giá cơ bản (VND)",
      "Số biến thể",
      "Trạng thái",
      "Nổi bật",
      "Ngày tạo",
    ];
    styleSheetHeader(ws, "Danh sách sản phẩm bánh kem", dateRangeLabel, headers.length);
    ws.addRow(headers);
    styleTableHeaders(ws, 4);

    const products = await prisma.product.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        translations: true,
        category: { include: { translations: true } },
        variants: true,
      },
    });

    let priceSum = 0;
    products.forEach((p, idx) => {
      const vi = p.translations.find((t) => t.locale === "vi");
      const en = p.translations.find((t) => t.locale === "en");
      const cat = p.category.translations.find((t) => t.locale === "vi");
      priceSum += p.basePriceVnd;

      const row = ws.addRow([
        idx + 1,
        p.sku,
        vi?.name ?? p.slug,
        en?.name ?? p.slug,
        cat?.name ?? p.category.slug,
        p.basePriceVnd,
        p.variants.length,
        p.isAvailable ? "Đang bán" : "Đang ẩn",
        p.isFeatured ? "Có" : "Không",
        p.createdAt,
      ]);
      row.getCell(6).numFmt = VND_FORMAT;
      row.getCell(10).numFmt = DATE_FORMAT;
    });

    const totalRow = ws.addRow([
      "",
      "TỔNG CỘNG",
      `${products.length} sản phẩm`,
      "",
      "Giá TB:",
      products.length ? Math.round(priceSum / products.length) : 0,
      products.reduce((s, p) => s + p.variants.length, 0),
      "",
      "",
      "",
    ]);
    totalRow.getCell(6).numFmt = VND_FORMAT;
    styleTotalRow(ws, totalRow);

    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + products.length, column: headers.length } };
    setAutoColumnWidths(ws, [6, 12, 24, 24, 18, 18, 12, 14, 10, 14]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    return { buffer: buf, filename: "maison-de-cake-san-pham.xlsx" };
  }

  // 2. ORDERS REPORT
  if (params.type === "orders") {
    const ws = wb.addWorksheet("Danh sách đơn hàng");
    const headers = [
      "STT",
      "Mã đơn hàng",
      "Ngày đặt",
      "Khách hàng",
      "Số điện thoại",
      "Hình thức",
      "Ngày nhận",
      "Trạng thái đơn",
      "Thanh toán",
      "Tiền hàng",
      "Giảm voucher",
      "Giảm điểm",
      "Phí giao",
      "Tổng thanh toán",
      "Điểm đã tích",
    ];
    styleSheetHeader(ws, "Danh sách đơn hàng", dateRangeLabel, headers.length);
    ws.addRow(headers);
    styleTableHeaders(ws, 4);

    const orders = await prisma.order.findMany({
      where: {
        ...(fromDate || toDate
          ? {
              createdAt: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    let sumMerch = 0;
    let sumVoucher = 0;
    let sumPointsDisc = 0;
    let sumShip = 0;
    let sumTotal = 0;
    let sumEarned = 0;

    orders.forEach((o, idx) => {
      const merch = o.subtotalVnd + o.accessoriesFeeVnd;
      sumMerch += merch;
      sumVoucher += o.discountVnd;
      sumPointsDisc += o.pointsDiscountVnd;
      sumShip += o.shippingFeeVnd;
      sumTotal += o.totalVnd;
      sumEarned += o.pointsEarned;

      const row = ws.addRow([
        idx + 1,
        o.orderNumber,
        o.createdAt,
        o.customerName,
        o.customerPhone,
        o.deliveryMethod === "DELIVERY" ? "Giao tận nơi" : "Nhận tại tiệm",
        o.deliveryDate,
        o.status,
        o.paymentStatus,
        merch,
        o.discountVnd,
        o.pointsDiscountVnd,
        o.shippingFeeVnd,
        o.totalVnd,
        o.pointsEarned,
      ]);
      row.getCell(3).numFmt = DATETIME_FORMAT;
      [10, 11, 12, 13, 14].forEach((c) => {
        row.getCell(c).numFmt = VND_FORMAT;
      });
    });

    const totalRow = ws.addRow([
      "",
      "TỔNG CỘNG",
      `${orders.length} đơn`,
      "",
      "",
      "",
      "",
      "",
      "",
      sumMerch,
      sumVoucher,
      sumPointsDisc,
      sumShip,
      sumTotal,
      sumEarned,
    ]);
    [10, 11, 12, 13, 14].forEach((c) => {
      totalRow.getCell(c).numFmt = VND_FORMAT;
    });
    styleTotalRow(ws, totalRow);

    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + orders.length, column: headers.length } };
    setAutoColumnWidths(ws, [6, 20, 18, 22, 14, 15, 13, 18, 14, 16, 15, 15, 14, 18, 13]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    return { buffer: buf, filename: "maison-de-cake-don-hang.xlsx" };
  }

  // 3. CUSTOMERS REPORT
  if (params.type === "customers") {
    const ws = wb.addWorksheet("Danh sách khách hàng");
    const headers = [
      "STT",
      "Họ và tên",
      "Email",
      "Số điện thoại",
      "Ngày tham gia",
      "Số đơn hàng",
      "Tổng chi tiêu đã TT",
      "Hạng thành viên",
      "Điểm hiện có",
      "Tổng điểm tích lũy",
    ];
    styleSheetHeader(ws, "Danh sách khách hàng & Thành viên", dateRangeLabel, headers.length);
    ws.addRow(headers);
    styleTableHeaders(ws, 4);

    const users = await prisma.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      include: {
        loyaltyAccount: true,
        orders: {
          select: { totalVnd: true, paidAmountVnd: true, paymentStatus: true, status: true },
        },
      },
    });

    let totalOrders = 0;
    let totalSpent = 0;
    let totalBalance = 0;
    let totalLifetime = 0;

    users.forEach((u, idx) => {
      const paidSpent = u.orders
        .filter((o) => o.paymentStatus === PaymentStatus.PAID && o.status !== OrderStatus.CANCELLED)
        .reduce((s, o) => s + (o.paidAmountVnd || o.totalVnd), 0);
      const bal = u.loyaltyAccount?.pointsBalance ?? 0;
      const life = u.loyaltyAccount?.lifetimePoints ?? 0;
      const tier = u.loyaltyAccount?.tier ?? "MEMBER";

      totalOrders += u.orders.length;
      totalSpent += paidSpent;
      totalBalance += bal;
      totalLifetime += life;

      const row = ws.addRow([
        idx + 1,
        u.name,
        u.email,
        u.phone || "",
        u.createdAt,
        u.orders.length,
        paidSpent,
        tier,
        bal,
        life,
      ]);
      row.getCell(5).numFmt = DATE_FORMAT;
      row.getCell(7).numFmt = VND_FORMAT;
    });

    const totalRow = ws.addRow([
      "",
      "TỔNG CỘNG",
      `${users.length} khách hàng`,
      "",
      "",
      totalOrders,
      totalSpent,
      "",
      totalBalance,
      totalLifetime,
    ]);
    totalRow.getCell(7).numFmt = VND_FORMAT;
    styleTotalRow(ws, totalRow);

    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + users.length, column: headers.length } };
    setAutoColumnWidths(ws, [6, 22, 28, 15, 14, 13, 20, 16, 14, 18]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    return { buffer: buf, filename: "maison-de-cake-khach-hang.xlsx" };
  }

  // 4. REVENUE REPORT
  if (params.type === "revenue") {
    const ws = wb.addWorksheet("Báo cáo doanh thu");
    const headers = [
      "Ngày (VN)",
      "Số đơn đã thanh toán",
      "Tiền hàng (VND)",
      "Giảm giá Voucher",
      "Giảm từ Điểm",
      "Phí giao hàng",
      "Doanh thu thực thu (VND)",
    ];
    styleSheetHeader(ws, "Báo cáo doanh thu theo ngày", dateRangeLabel, headers.length);
    ws.addRow(headers);
    styleTableHeaders(ws, 4);

    const paidOrders = await prisma.order.findMany({
      where: {
        paymentStatus: PaymentStatus.PAID,
        status: { not: OrderStatus.CANCELLED },
        ...(fromDate || toDate
          ? {
              createdAt: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
              },
            }
          : {}),
      },
      orderBy: { createdAt: "asc" },
    });

    const vnFmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });

    const grouped = new Map<
      string,
      { count: number; merch: number; voucher: number; pointsDisc: number; ship: number; revenue: number }
    >();

    for (const o of paidOrders) {
      const day = vnFmt.format(o.createdAt);
      const cur = grouped.get(day) ?? {
        count: 0,
        merch: 0,
        voucher: 0,
        pointsDisc: 0,
        ship: 0,
        revenue: 0,
      };
      cur.count += 1;
      cur.merch += o.subtotalVnd + o.accessoriesFeeVnd;
      cur.voucher += o.discountVnd;
      cur.pointsDisc += o.pointsDiscountVnd;
      cur.ship += o.shippingFeeVnd;
      cur.revenue += o.paidAmountVnd || o.totalVnd;
      grouped.set(day, cur);
    }

    const entries = Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));
    let sumCount = 0;
    let sumMerch = 0;
    let sumVoucher = 0;
    let sumPoints = 0;
    let sumShip = 0;
    let sumRev = 0;

    for (const [day, d] of entries) {
      sumCount += d.count;
      sumMerch += d.merch;
      sumVoucher += d.voucher;
      sumPoints += d.pointsDisc;
      sumShip += d.ship;
      sumRev += d.revenue;

      const row = ws.addRow([day, d.count, d.merch, d.voucher, d.pointsDisc, d.ship, d.revenue]);
      [3, 4, 5, 6, 7].forEach((c) => {
        row.getCell(c).numFmt = VND_FORMAT;
      });
    }

    const totalRow = ws.addRow([
      "TỔNG CỘNG",
      sumCount,
      sumMerch,
      sumVoucher,
      sumPoints,
      sumShip,
      sumRev,
    ]);
    [3, 4, 5, 6, 7].forEach((c) => {
      totalRow.getCell(c).numFmt = VND_FORMAT;
    });
    styleTotalRow(ws, totalRow);

    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + entries.length, column: headers.length } };
    setAutoColumnWidths(ws, [15, 20, 18, 18, 16, 16, 22]);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    return { buffer: buf, filename: "maison-de-cake-doanh-thu.xlsx" };
  }

  // 5. LOYALTY POINTS REPORT
  const ws = wb.addWorksheet("Báo cáo tích điểm");
  const headers = [
    "STT",
    "Thời gian",
    "Khách hàng",
    "Email",
    "Hạng hiện tại",
    "Loại giao dịch",
    "Mã đơn hàng",
    "Biến động điểm",
    "Số dư sau GD",
    "Ghi chú",
  ];
  styleSheetHeader(ws, "Báo cáo tích điểm Maison Rewards", dateRangeLabel, headers.length);
  ws.addRow(headers);
  styleTableHeaders(ws, 4);

  const txs = await prisma.loyaltyTransaction.findMany({
    where: {
      ...(fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      account: { select: { tier: true } },
      order: { select: { orderNumber: true } },
    },
  });

  let sumEarned = 0;
  let sumRedeemed = 0;

  txs.forEach((tx, idx) => {
    if (tx.pointsDelta > 0) sumEarned += tx.pointsDelta;
    else sumRedeemed += Math.abs(tx.pointsDelta);

    const row = ws.addRow([
      idx + 1,
      tx.createdAt,
      tx.user.name,
      tx.user.email,
      tx.account.tier,
      tx.type,
      tx.order?.orderNumber ?? "",
      tx.pointsDelta,
      tx.balanceAfter,
      tx.descriptionVi,
    ]);
    row.getCell(2).numFmt = DATETIME_FORMAT;
  });

  const totalRow = ws.addRow([
    "",
    "TỔNG KẾT",
    `${txs.length} giao dịch`,
    `Tổng cộng: +${sumEarned} pts`,
    `Đã đổi/điều chỉnh: -${sumRedeemed} pts`,
    "",
    "",
    sumEarned - sumRedeemed,
    "",
    "",
  ]);
  styleTotalRow(ws, totalRow);

  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + txs.length, column: headers.length } };
  setAutoColumnWidths(ws, [6, 18, 22, 26, 14, 14, 20, 15, 14, 34]);
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return { buffer: buf, filename: "maison-de-cake-tich-diem.xlsx" };
}
