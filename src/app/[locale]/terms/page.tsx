import { setRequestLocale } from "next-intl/server";

export default async function TermsPage({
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
        {isVi ? "Điều khoản sử dụng" : "Terms & Conditions"}
      </h1>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-muted">
        <p>
          {isVi
            ? "Khi đặt bánh tại Maison de Cake, đơn hàng chỉ chính thức được xếp lịch sản xuất sau khi nhân viên xác nhận công suất và (nếu áp dụng) xác minh khoản đặt cọc."
            : "Orders placed at Maison de Cake enter the baking schedule once our team confirms production capacity and verifies any required deposit."}
        </p>
        <p>
          {isVi
            ? "Bản vẽ trực tiếp trong Interactive Cake Studio là hình minh họa bố cục, màu kem và nội dung chữ. Do mọi sản phẩm đều hoàn thiện thủ công bằng nguyên liệu tươi theo mùa, màu sắc tự nhiên và chi tiết hoa quả có thể có biến thiên nhẹ."
            : "The live preview in Interactive Cake Studio illustrates palette, tier proportion, and inscription layout. Because all cakes are handcrafted with fresh seasonal ingredients, subtle natural variations may occur."}
        </p>
        <p>
          {isVi
            ? "Toàn bộ giá hiển thị ban đầu trong hệ thống là dữ liệu mẫu demo để kiểm thử quy trình thương mại điện tử và cần được chủ cửa hàng rà soát trước khi triển khai kinh doanh chính thức."
            : "Initial catalog prices represent demonstration baseline figures and must be reviewed and confirmed by the bakery owner in the Admin Dashboard prior to commercial trading."}
        </p>
      </div>
    </div>
  );
}
