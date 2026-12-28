import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ShippingPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = (raw === "en" ? "en" : "vi") as AppLocale;
  setRequestLocale(locale);
  const isVi = locale === "vi";

  const zones = await prisma.deliveryZone.findMany({
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="font-editorial text-4xl text-ink sm:text-5xl">
        {isVi ? "Chính sách giao bánh lạnh 4°C" : "Chilled Delivery Policy"}
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink-muted">
        {isVi
          ? "Bánh kem tươi và bánh mousse nhạy cảm với nhiệt độ và rung lắc. Maison de Cake tổ chức giao hàng theo khu vực địa lý thực tế và cung cấp tùy chọn nhận trực tiếp tại xưởng Thảo Điền."
          : "Fresh Chantilly and mousse entremets are sensitive to heat and vibration. Maison de Cake schedules chilled couriers by district and offers complimentary pickup at our Thao Dien atelier."}
      </p>

      <div className="mt-10 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-ink-muted">
              <th className="px-5 py-3.5 font-medium">
                {isVi ? "Khu vực" : "Delivery Zone"}
              </th>
              <th className="px-5 py-3.5 text-right font-medium">
                {isVi ? "Phí tiêu chuẩn" : "Standard Fee"}
              </th>
              <th className="px-5 py-3.5 text-right font-medium">
                {isVi ? "Miễn phí từ" : "Free From"}
              </th>
              <th className="px-5 py-3.5 text-right font-medium">
                {isVi ? "Phụ phí bánh nhiều tầng" : "Multi-Tier Surcharge"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="px-5 py-4 text-ink">
                  <div className="font-medium">
                    {isVi ? z.nameVi : z.nameEn}
                  </div>
                  {!z.isSupported && (
                    <span className="text-xs text-[var(--danger)]">
                      {isVi ? "Chưa hỗ trợ giao tận nơi" : "Pickup only"}
                    </span>
                  )}
                </td>
                <td className="px-5 py-4 text-right tabular-nums">
                  {z.isSupported ? formatVnd(z.baseFeeVnd, locale) : "—"}
                </td>
                <td className="px-5 py-4 text-right tabular-nums">
                  {z.freeShippingThresholdVnd
                    ? formatVnd(z.freeShippingThresholdVnd, locale)
                    : "—"}
                </td>
                <td className="px-5 py-4 text-right tabular-nums">
                  {z.isSupported
                    ? `+${formatVnd(z.multiTierSurchargeVnd, locale)}`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-10 space-y-5 text-sm leading-relaxed text-ink-muted">
        <h2 className="font-editorial text-2xl text-ink">
          {isVi ? "Điều kiện vận chuyển bánh nhiều tầng" : "Multi-Tier Cake Handling"}
        </h2>
        <p>
          {isVi
            ? "Bánh 2 tầng trở lên được vận chuyển bằng xe ô tô giữ lạnh để tránh nghiêng đổ, do đó áp dụng phụ phí vận chuyển riêng theo từng vùng và yêu cầu có người nhận trực tiếp kiểm tra bánh tại điểm giao."
            : "Two-tier and three-tier cakes travel exclusively in air-conditioned vehicles to protect structural dowels. A dedicated multi-tier surcharge applies per zone, and direct handover inspection is required."}
        </p>
      </div>
    </div>
  );
}
