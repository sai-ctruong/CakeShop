"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    qVi: "Tôi cần đặt bánh trước bao lâu?",
    qEn: "How far in advance should I order?",
    aVi: "Bánh signature 1 tầng cần đặt trước tối thiểu 4–6 giờ tùy mẫu. Bánh 2 tầng (Celebration Royale) hoặc bánh thiết kế phức tạp cần đặt trước tối thiểu 24–48 giờ. Trong một số khung giờ còn công suất, xưởng có hỗ trợ đặt gấp kèm phụ phí.",
    aEn: "Single-tier signature cakes require 4–6 hours notice depending on recipe. Two-tier and complex custom studio cakes require 24–48 hours. When kitchen capacity permits, rush slots are available with a surcharge.",
  },
  {
    qVi: "Bánh được bảo quản và giao hàng như thế nào?",
    qEn: "How are cakes chilled and delivered?",
    aVi: "Tất cả bánh được đóng hộp cứng kèm đá gel thực phẩm và vận chuyển bằng thùng giữ nhiệt 4°C trong khu vực nội thành TP.HCM. Sau khi nhận bánh, vui lòng bảo quản ngăn mát 2°C – 5°C và dùng ngon nhất trong 24 – 48 giờ.",
    aEn: "All cakes travel in insulated 4°C thermal boxes with food-safe gel packs across Ho Chi Minh City. Once received, refrigerate at 2°C – 5°C and enjoy within 24–48 hours.",
  },
  {
    qVi: "Tôi có thể yêu cầu giảm ngọt hoặc không chứa hạt/rượu không?",
    qEn: "Can I request less sugar, alcohol-free, or nut-free adjustments?",
    aVi: "Các dòng bánh tại Maison de Cake vốn có độ ngọt thanh. Tiramisu và Black Forest có phiên bản không cồn; bạn có thể ghi chú dị ứng ngay tại trang thanh toán hoặc trong Interactive Cake Studio. Lưu ý xưởng vẫn sử dụng bột mì, sữa, trứng và các loại hạt trong cùng không gian bếp.",
    aEn: "Our recipes are naturally light in sweetness. Alcohol-free versions of Tiramisu and Black Forest are available, and allergy notes can be added at checkout or in Cake Studio. Please note our atelier handles wheat, dairy, eggs, and tree nuts.",
  },
  {
    qVi: "Khi nào đơn hàng cần đặt cọc?",
    qEn: "When is a deposit required?",
    aVi: "Các đơn hàng có giá trị từ 1.000.000đ trở lên hoặc bánh nhiều tầng cần đặt cọc 50% trước khi bếp bắt đầu sản xuất. Bạn có thể chuyển khoản ngân hàng để nhân viên xác minh hoặc thanh toán qua cổng trực tuyến khi được kích hoạt.",
    aEn: "Orders totaling 1,000,000 VND or above and all multi-tier cakes require a 50% deposit prior to baking. Bank transfers are verified by our team before production begins.",
  },
  {
    qVi: "Chính sách hủy hoặc đổi lịch nhận bánh ra sao?",
    qEn: "Can I cancel or reschedule my order?",
    aVi: "Khách hàng có thể hủy đơn trực tuyến miễn phí khi đơn ở trạng thái Chờ xác nhận hoặc Đã xác nhận (trước khi bếp bắt đầu làm bánh tối thiểu 6 giờ). Khi đơn đã chuyển sang Đang làm bánh, vui lòng liên hệ trực tiếp hotline để xưởng hỗ trợ.",
    aEn: "Orders may be cancelled online while Pending Confirmation or Confirmed (at least 6 hours before production). Once an order enters In Production, please call our atelier hotline directly.",
  },
];

export default function FaqPage() {
  const locale = useLocale();
  const isVi = locale === "vi";
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="font-editorial text-4xl text-ink sm:text-5xl">
        {isVi ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
      </h1>
      <p className="mt-4 text-base text-ink-muted">
        {isVi
          ? "Những thông tin cần thiết về thời gian nướng bánh, vận chuyển lạnh và bảo quản."
          : "Essential details on baking lead times, chilled delivery, and cake care."}
      </p>

      <div className="mt-10 divide-y divide-border border-y border-border">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left"
              >
                <span className="font-editorial text-2xl text-ink">
                  {isVi ? item.qVi : item.qEn}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-300 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.5}
                />
              </button>
              {isOpen && (
                <p className="mt-3 pr-8 text-sm leading-relaxed text-ink-muted">
                  {isVi ? item.aVi : item.aEn}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
