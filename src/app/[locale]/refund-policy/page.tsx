import { setRequestLocale } from "next-intl/server";

export default async function RefundPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isVi = locale === "vi";

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="font-editorial text-4xl text-ink sm:text-5xl">
        {isVi ? "Chính sách hủy đơn & hoàn tiền" : "Cancellation & Refund Policy"}
      </h1>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-muted">
        <section>
          <h2 className="font-editorial text-2xl text-ink">
            {isVi ? "1. Điều kiện hủy đơn hàng" : "1. Order Cancellation Eligibility"}
          </h2>
          <p className="mt-2">
            {isVi
              ? "Khách hàng có thể tự yêu cầu hủy đơn trong tài khoản khi đơn đang ở trạng thái Chờ xác nhận hoặc Đã xác nhận (trước giờ bắt đầu sản xuất tối thiểu 6 giờ). Mọi khoản đã chuyển khoản sẽ được hoàn 100% trong vòng 1–3 ngày làm việc."
              : "Customers may cancel directly inside My Account while the order is Pending Confirmation or Confirmed (at least 6 hours prior to baking). Any verified prepayment is refunded 100% within 1–3 business days."}
          </p>
        </section>
        <section>
          <h2 className="font-editorial text-2xl text-ink">
            {isVi ? "2. Đơn hàng đang sản xuất hoặc bánh thiết kế riêng" : "2. In-Production & Bespoke Studio Orders"}
          </h2>
          <p className="mt-2">
            {isVi
              ? "Do bánh được làm thủ công theo đúng ngày nhận và nội dung viết riêng, đơn đã chuyển sang trạng thái Đang làm bánh không thể hủy ngang để hoàn tiền toàn bộ. Trường hợp bất khả kháng, vui lòng liên hệ hotline để xưởng hỗ trợ dời khung giờ trong ngày."
              : "Because every cake is freshly baked to order with custom inscriptions, orders already In Production cannot be cancelled for a full refund. Contact our hotline for same-day rescheduling options."}
          </p>
        </section>
        <section>
          <h2 className="font-editorial text-2xl text-ink">
            {isVi ? "3. Cam kết chất lượng khi giao nhận" : "3. Delivery Quality Guarantee"}
          </h2>
          <p className="mt-2">
            {isVi
              ? "Vui lòng kiểm tra bánh cùng nhân viên giao hàng ngay lúc nhận. Nếu bánh bị hư hỏng do vận chuyển của xưởng, sai mẫu hoặc sai chữ viết so với xác nhận đơn, Maison de Cake sẽ làm mới bù trong thời gian sớm nhất hoặc hoàn tiền 100%."
              : "Please inspect your cake upon handover. If our courier causes structural damage or the cake differs from your confirmed order specification, Maison de Cake will replace it promptly or issue a 100% refund."}
          </p>
        </section>
      </div>
    </div>
  );
}
