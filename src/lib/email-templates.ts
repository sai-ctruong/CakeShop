import type { EmailTemplateType, Locale } from "@prisma/client";
import { formatDateVn, formatVnd } from "./format";
import { escapeHtml } from "./security";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";

function wrapEmailLayout(params: {
  locale: Locale;
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const isVi = params.locale === "vi";
  return `<!DOCTYPE html>
<html lang="${params.locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>MAISON DE CAKE</title>
</head>
<body style="margin:0;padding:0;background-color:#FFF9F7;color:#29252A;font-family:'Be Vietnam Pro','Helvetica Neue',Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFF9F7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #EFE5E8;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 36px 20px 36px;background-color:#FFF0F4;border-bottom:1px solid #EFE5E8;text-align:center;">
              <div style="font-size:22px;letter-spacing:0.04em;color:#D94B75;font-weight:800;">
                MAISON DE CAKE
              </div>
              <div style="margin-top:4px;font-size:13px;color:#6B6670;">
                ${isVi ? "Ngọt ngào cho mọi khoảnh khắc" : "Sweet moments made fresh daily"}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 36px;">
              <h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;font-weight:700;color:#29252A;">
                ${escapeHtml(params.heading)}
              </h1>
              <div style="font-size:15px;line-height:1.65;color:#29252A;">
                ${params.bodyHtml}
              </div>
              ${
                params.ctaLabel && params.ctaUrl
                  ? `<div style="margin-top:26px;">
                      <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#D94B75;color:#FFFFFF;text-decoration:none;padding:12px 26px;font-size:14px;font-weight:600;border-radius:999px;">
                        ${escapeHtml(params.ctaLabel)}
                      </a>
                    </div>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="padding:20px 36px;background-color:#FFF9F7;border-top:1px solid #EFE5E8;font-size:12px;line-height:1.6;color:#6B6670;">
              <div><strong>MAISON DE CAKE</strong> · 42 Xuân Thủy, Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh</div>
              <div>Hotline: 028 3822 6868 · atelier@maisondecake.vn</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface OrderEmailData {
  orderNumber: string;
  trackingCode: string;
  locale: Locale;
  customerName: string;
  recipientName: string;
  recipientPhone: string;
  deliveryMethod: "DELIVERY" | "PICKUP";
  deliveryAddress?: string | null;
  deliveryDate: string;
  deliverySlotLabel: string;
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  pointsDiscountVnd?: number;
  shippingFeeVnd: number;
  rushFeeVnd: number;
  totalVnd: number;
  paidAmountVnd: number;
  cancellationReason?: string | null;
  items: Array<{
    titleVi: string;
    titleEn: string;
    quantity: number;
    unitPriceVnd: number;
    totalPriceVnd: number;
    inscriptionText?: string | null;
    summaryText?: string;
  }>;
}

function buildOrderTableHtml(order: OrderEmailData): string {
  const isVi = order.locale === "vi";
  const rows = order.items
    .map((item) => {
      const title = isVi ? item.titleVi : item.titleEn;
      return `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #EFE8DF;">
          <div style="font-weight:600;color:#34241F;">${escapeHtml(title)}</div>
          ${
            item.summaryText
              ? `<div style="font-size:12px;color:#7A665E;margin-top:3px;">${escapeHtml(item.summaryText)}</div>`
              : ""
          }
          ${
            item.inscriptionText
              ? `<div style="font-size:12px;color:#A65E6B;margin-top:3px;">${isVi ? "Chữ trên bánh" : "Inscription"}: “${escapeHtml(item.inscriptionText)}”</div>`
              : ""
          }
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #EFE8DF;text-align:center;color:#47352F;">×${item.quantity}</td>
        <td style="padding:12px 0;border-bottom:1px solid #EFE8DF;text-align:right;font-weight:600;color:#34241F;white-space:nowrap;">${formatVnd(item.totalPriceVnd, order.locale)}</td>
      </tr>`;
    })
    .join("");

  return `
  <div style="margin:20px 0;padding:16px 20px;background-color:#FAF7F2;border:1px solid #EAE0D6;">
    <div style="font-size:13px;color:#7A665E;">${isVi ? "Mã đơn hàng" : "Order Number"}: <strong style="color:#34241F;">${escapeHtml(order.orderNumber)}</strong></div>
    <div style="font-size:13px;color:#7A665E;margin-top:4px;">${isVi ? "Mã tra cứu" : "Tracking Code"}: <strong style="color:#34241F;">${escapeHtml(order.trackingCode)}</strong></div>
    <div style="font-size:13px;color:#7A665E;margin-top:4px;">${isVi ? "Ngày & khung giờ nhận" : "Delivery / Pickup Schedule"}: <strong style="color:#34241F;">${escapeHtml(formatDateVn(order.deliveryDate, order.locale))} · ${escapeHtml(order.deliverySlotLabel)}</strong></div>
    <div style="font-size:13px;color:#7A665E;margin-top:4px;">${isVi ? "Người nhận" : "Recipient"}: <strong style="color:#34241F;">${escapeHtml(order.recipientName)} (${escapeHtml(order.recipientPhone)})</strong></div>
    <div style="font-size:13px;color:#7A665E;margin-top:4px;">${isVi ? "Hình thức" : "Fulfillment"}: <strong style="color:#34241F;">${
      order.deliveryMethod === "PICKUP"
        ? isVi
          ? "Nhận tại xưởng 42 Xuân Thủy, Thảo Điền"
          : "Atelier Pickup — 42 Xuan Thuy, Thao Dien"
        : escapeHtml(order.deliveryAddress || "")
    }</strong></div>
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px;">
    ${rows}
  </table>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;font-size:14px;">
    <tr>
      <td style="padding:4px 0;color:#7A665E;">${isVi ? "Tạm tính bánh" : "Subtotal"}</td>
      <td style="padding:4px 0;text-align:right;">${formatVnd(order.subtotalVnd, order.locale)}</td>
    </tr>
    ${
      order.accessoriesFeeVnd > 0
        ? `<tr><td style="padding:4px 0;color:#7A665E;">${isVi ? "Phụ kiện" : "Accessories"}</td><td style="padding:4px 0;text-align:right;">${formatVnd(order.accessoriesFeeVnd, order.locale)}</td></tr>`
        : ""
    }
    ${
      order.discountVnd > 0
        ? `<tr><td style="padding:4px 0;color:#248252;">${isVi ? "Giảm giá voucher" : "Voucher Discount"}</td><td style="padding:4px 0;text-align:right;color:#248252;">-${formatVnd(order.discountVnd, order.locale)}</td></tr>`
        : ""
    }
    ${
      (order.pointsDiscountVnd ?? 0) > 0
        ? `<tr><td style="padding:4px 0;color:#D94B75;">${isVi ? "Giảm từ điểm Maison Rewards" : "Maison Rewards Points"}</td><td style="padding:4px 0;text-align:right;color:#D94B75;">-${formatVnd(order.pointsDiscountVnd ?? 0, order.locale)}</td></tr>`
        : ""
    }
    <tr>
      <td style="padding:4px 0;color:#7A665E;">${isVi ? "Phí giao lạnh" : "Chilled Delivery"}</td>
      <td style="padding:4px 0;text-align:right;">${order.shippingFeeVnd === 0 ? (isVi ? "Miễn phí" : "Complimentary") : formatVnd(order.shippingFeeVnd, order.locale)}</td>
    </tr>
    ${
      order.rushFeeVnd > 0
        ? `<tr><td style="padding:4px 0;color:#7A665E;">${isVi ? "Phụ phí đặt gấp" : "Rush Surcharge"}</td><td style="padding:4px 0;text-align:right;">${formatVnd(order.rushFeeVnd, order.locale)}</td></tr>`
        : ""
    }
    <tr>
      <td style="padding:12px 0 0 0;border-top:1px solid #34241F;font-weight:700;font-size:16px;color:#34241F;">${isVi ? "Tổng thanh toán" : "Total"}</td>
      <td style="padding:12px 0 0 0;border-top:1px solid #34241F;text-align:right;font-weight:700;font-size:16px;color:#34241F;">${formatVnd(order.totalVnd, order.locale)}</td>
    </tr>
  </table>`;
}

export function renderAuthEmail(params: {
  type: "EMAIL_VERIFICATION" | "PASSWORD_RESET";
  locale: Locale;
  name: string;
  actionUrl: string;
}): { subject: string; htmlBody: string; textBody: string } {
  const isVi = params.locale === "vi";
  if (params.type === "EMAIL_VERIFICATION") {
    const subject = isVi
      ? "Xác minh tài khoản — MAISON DE CAKE"
      : "Verify your email — MAISON DE CAKE";
    const heading = isVi ? "Chào mừng đến với Maison de Cake" : "Welcome to Maison de Cake";
    const bodyHtml = isVi
      ? `<p>Xin chào ${escapeHtml(params.name)},</p><p>Cảm ơn bạn đã đăng ký tài khoản tại Maison de Cake. Vui lòng nhấn nút bên dưới để xác minh địa chỉ email của bạn. Liên kết có hiệu lực trong 24 giờ và chỉ sử dụng một lần.</p>`
      : `<p>Hello ${escapeHtml(params.name)},</p><p>Thank you for creating an account with Maison de Cake. Please click the button below to verify your email address. This single-use link expires in 24 hours.</p>`;
    const ctaLabel = isVi ? "Xác minh địa chỉ email" : "Verify Email Address";
    return {
      subject,
      htmlBody: wrapEmailLayout({
        locale: params.locale,
        preheader: subject,
        heading,
        bodyHtml,
        ctaLabel,
        ctaUrl: params.actionUrl,
      }),
      textBody: `${heading}\n\n${ctaLabel}: ${params.actionUrl}`,
    };
  }

  const subject = isVi
    ? "Đặt lại mật khẩu — MAISON DE CAKE"
    : "Reset your password — MAISON DE CAKE";
  const heading = isVi ? "Yêu cầu đặt lại mật khẩu" : "Password Reset Request";
  const bodyHtml = isVi
    ? `<p>Xin chào ${escapeHtml(params.name)},</p><p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn nút bên dưới để tạo mật khẩu mới (liên kết hết hạn sau 60 phút và chỉ dùng một lần). Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>`
    : `<p>Hello ${escapeHtml(params.name)},</p><p>We received a request to reset your password. Use the button below within 60 minutes (single-use link). If you did not request this, you may safely ignore this email.</p>`;
  const ctaLabel = isVi ? "Đặt lại mật khẩu mới" : "Reset Password";
  return {
    subject,
    htmlBody: wrapEmailLayout({
      locale: params.locale,
      preheader: subject,
      heading,
      bodyHtml,
      ctaLabel,
      ctaUrl: params.actionUrl,
    }),
    textBody: `${heading}\n\n${ctaLabel}: ${params.actionUrl}`,
  };
}

export function renderOrderLifecycleEmail(
  templateType: Exclude<EmailTemplateType, "EMAIL_VERIFICATION" | "PASSWORD_RESET">,
  order: OrderEmailData
): { subject: string; htmlBody: string; textBody: string } {
  const isVi = order.locale === "vi";
  const localePrefix = `/${order.locale}`;
  const trackUrl = `${APP_URL}${localePrefix}/track-order?code=${encodeURIComponent(order.orderNumber)}`;

  const copyMap: Record<
    Exclude<EmailTemplateType, "EMAIL_VERIFICATION" | "PASSWORD_RESET">,
    { subjectVi: string; subjectEn: string; headingVi: string; headingEn: string; introVi: string; introEn: string }
  > = {
    ORDER_RECEIVED: {
      subjectVi: `Đã tiếp nhận đơn hàng #${order.orderNumber} — MAISON DE CAKE`,
      subjectEn: `Order Received #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Chúng tôi đã tiếp nhận đơn bánh của bạn",
      headingEn: "We have received your cake order",
      introVi: `Xin chào ${order.customerName}, cảm ơn bạn đã đặt bánh tại Maison de Cake. Đơn hàng đang ở trạng thái Chờ xác nhận và nhân viên của chúng tôi sẽ kiểm tra lịch bếp trong thời gian sớm nhất.`,
      introEn: `Hello ${order.customerName}, thank you for ordering from Maison de Cake. Your order is awaiting confirmation from our atelier team.`,
    },
    ORDER_CONFIRMED: {
      subjectVi: `Đơn hàng #${order.orderNumber} đã được xác nhận — MAISON DE CAKE`,
      subjectEn: `Order Confirmed #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Đơn bánh đã được xếp lịch sản xuất",
      headingEn: "Your order has been confirmed",
      introVi: `Xin chào ${order.customerName}, đội ngũ Maison de Cake đã xác nhận đơn hàng #${order.orderNumber} và giữ suất sản xuất đúng khung giờ bạn chọn.`,
      introEn: `Hello ${order.customerName}, our team has confirmed order #${order.orderNumber} and reserved your baking slot.`,
    },
    PAYMENT_CONFIRMED: {
      subjectVi: `Xác nhận thanh toán đơn #${order.orderNumber} — MAISON DE CAKE`,
      subjectEn: `Payment Confirmed for #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Thanh toán đã được xác minh",
      headingEn: "Your payment has been verified",
      introVi: `Xin chào ${order.customerName}, chúng tôi đã xác nhận khoản thanh toán ${formatVnd(order.paidAmountVnd || order.totalVnd, "vi")} cho đơn hàng #${order.orderNumber}.`,
      introEn: `Hello ${order.customerName}, we have verified payment of ${formatVnd(order.paidAmountVnd || order.totalVnd, "en")} for order #${order.orderNumber}.`,
    },
    ORDER_IN_PRODUCTION: {
      subjectVi: `Bếp bánh đang thực hiện đơn #${order.orderNumber} — MAISON DE CAKE`,
      subjectEn: `Your cake is being crafted #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Bánh của bạn đang được nướng & trang trí thủ công",
      headingEn: "Our pastry chefs are crafting your cake",
      introVi: `Xin chào ${order.customerName}, các nghệ nhân tại xưởng Thảo Điền đã bắt đầu nướng cốt và đánh kem tươi cho đơn #${order.orderNumber}.`,
      introEn: `Hello ${order.customerName}, our pastry chefs at Thao Dien have begun baking and finishing order #${order.orderNumber}.`,
    },
    ORDER_READY_FOR_PICKUP: {
      subjectVi: `Đơn #${order.orderNumber} đã sẵn sàng nhận tại tiệm — MAISON DE CAKE`,
      subjectEn: `Order #${order.orderNumber} is Ready for Pickup — MAISON DE CAKE`,
      headingVi: "Chiếc bánh đã hoàn thiện và sẵn sàng đón bạn",
      headingEn: "Your cake is ready at our atelier",
      introVi: `Xin chào ${order.customerName}, đơn bánh #${order.orderNumber} đã được đóng hộp giữ lạnh và sẵn sàng tại 42 Xuân Thủy, Thảo Điền.`,
      introEn: `Hello ${order.customerName}, order #${order.orderNumber} is boxed, chilled, and ready for pickup at 42 Xuan Thuy, Thao Dien.`,
    },
    ORDER_OUT_FOR_DELIVERY: {
      subjectVi: `Đơn #${order.orderNumber} đang trên đường giao lạnh — MAISON DE CAKE`,
      subjectEn: `Order #${order.orderNumber} is Out for Chilled Delivery — MAISON DE CAKE`,
      headingVi: "Bánh đang được giao đến bạn",
      headingEn: "Your cake is on its way",
      introVi: `Xin chào ${order.customerName}, nhân viên giao lạnh 4°C của Maison de Cake đã xuất phát mang đơn #${order.orderNumber} đến người nhận ${order.recipientName}.`,
      introEn: `Hello ${order.customerName}, our chilled 4°C courier is on the way to ${order.recipientName} with order #${order.orderNumber}.`,
    },
    ORDER_COMPLETED: {
      subjectVi: `Đơn hàng #${order.orderNumber} đã hoàn thành — MAISON DE CAKE`,
      subjectEn: `Order Completed #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Cảm ơn bạn đã chọn Maison de Cake",
      headingEn: "Thank you for celebrating with Maison de Cake",
      introVi: `Xin chào ${order.customerName}, đơn hàng #${order.orderNumber} đã hoàn tất. Chúc bạn và những người thân yêu có một buổi tiệc thật ấm áp.`,
      introEn: `Hello ${order.customerName}, order #${order.orderNumber} is complete. We hope our patisserie brought quiet joy to your table.`,
    },
    ORDER_CANCELLED: {
      subjectVi: `Thông báo hủy đơn #${order.orderNumber} — MAISON DE CAKE`,
      subjectEn: `Order Cancelled #${order.orderNumber} — MAISON DE CAKE`,
      headingVi: "Đơn hàng của bạn đã được hủy",
      headingEn: "Your order has been cancelled",
      introVi: `Xin chào ${order.customerName}, đơn hàng #${order.orderNumber} đã được hủy.${order.cancellationReason ? ` Lý do: ${order.cancellationReason}.` : ""} Nếu bạn đã đặt cọc hoặc chuyển khoản, đội ngũ sẽ liên hệ hoàn tiền theo chính sách.`,
      introEn: `Hello ${order.customerName}, order #${order.orderNumber} has been cancelled.${order.cancellationReason ? ` Reason: ${order.cancellationReason}.` : ""} If any payment was received, our team will process your refund promptly.`,
    },
    REVIEW_REQUEST: {
      subjectVi: `Cảm nhận của bạn về chiếc bánh #${order.orderNumber} — MAISON DE CAKE`,
      subjectEn: `How was your cake from order #${order.orderNumber}? — MAISON DE CAKE`,
      headingVi: "Chia sẻ cảm nhận vị bánh cùng Maison de Cake",
      headingEn: "We would love your tasting notes",
      introVi: `Xin chào ${order.customerName}, hy vọng bạn đã có trải nghiệm đáng nhớ với đơn bánh #${order.orderNumber}. Bạn có thể đăng nhập tài khoản để gửi đánh giá đã xác minh mua hàng trực tiếp trên trang sản phẩm.`,
      introEn: `Hello ${order.customerName}, we hope your cake from order #${order.orderNumber} delighted everyone. Sign in to share a verified purchase review on the product page.`,
    },
  };

  const c = copyMap[templateType];
  const subject = isVi ? c.subjectVi : c.subjectEn;
  const heading = isVi ? c.headingVi : c.headingEn;
  const intro = isVi ? c.introVi : c.introEn;
  const bodyHtml = `<p>${escapeHtml(intro)}</p>${buildOrderTableHtml(order)}`;
  const ctaLabel = isVi ? "Theo dõi trạng thái đơn hàng" : "Track Order Status";

  return {
    subject,
    htmlBody: wrapEmailLayout({
      locale: order.locale,
      preheader: intro,
      heading,
      bodyHtml,
      ctaLabel,
      ctaUrl: trackUrl,
    }),
    textBody: `${heading}\n\n${intro}\n\n${isVi ? "Mã đơn" : "Order"}: ${order.orderNumber}\n${isVi ? "Mã tra cứu" : "Tracking"}: ${order.trackingCode}\n${isVi ? "Tổng cộng" : "Total"}: ${formatVnd(order.totalVnd, order.locale)}\n${ctaLabel}: ${trackUrl}`,
  };
}
