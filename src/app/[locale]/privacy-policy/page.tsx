import { setRequestLocale } from "next-intl/server";

export default async function PrivacyPolicyPage({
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
        {isVi ? "Chính sách bảo mật thông tin" : "Privacy Policy"}
      </h1>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-muted">
        <p>
          {isVi
            ? "Maison de Cake chỉ thu thập những thông tin tối thiểu cần thiết để xử lý đơn bánh, giao hàng đúng giờ và thông báo trạng thái đơn qua email: họ tên, email, số điện thoại, địa chỉ nhận bánh và ảnh tham khảo bạn chủ động tải lên trong Cake Studio."
            : "Maison de Cake collects only the minimum information required to bake, deliver, and notify you regarding your cake orders: name, email, phone number, delivery address, and optional Cake Studio reference images."}
        </p>
        <p>
          {isVi
            ? "Mật khẩu tài khoản được băm một chiều an toàn (bcrypt) và không bao giờ lưu ở dạng văn bản thuần. Chúng tôi không lưu số thẻ ngân hàng trên máy chủ của tiệm."
            : "Account passwords are salted and hashed with bcrypt and never stored in plaintext. We never store bank card numbers on our servers."}
        </p>
        <p>
          {isVi
            ? "Bạn có quyền cập nhật hồ sơ, xóa địa chỉ đã lưu hoặc gửi yêu cầu xóa dữ liệu tài khoản bất kỳ lúc nào qua email atelier@maisondecake.vn."
            : "You may update your profile, delete saved addresses, or request account data deletion at any time by emailing atelier@maisondecake.vn."}
        </p>
      </div>
    </div>
  );
}
