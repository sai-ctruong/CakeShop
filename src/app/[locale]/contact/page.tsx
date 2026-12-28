"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MapPin, Clock, Phone, Mail, CheckCircle2 } from "lucide-react";

export default function ContactPage() {
  const locale = useLocale();
  const tBrand = useTranslations("brand");
  const isVi = locale === "vi";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        phone: phone || null,
        orderNumber: orderNumber || null,
        subject,
        message,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || (isVi ? "Không thể gửi yêu cầu." : "Failed to submit inquiry."));
      return;
    }
    setSent(true);
    setName("");
    setEmail("");
    setPhone("");
    setOrderNumber("");
    setSubject("");
    setMessage("");
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="font-editorial text-4xl leading-[1.04] text-ink sm:text-5xl">
            {isVi ? "Liên hệ xưởng bánh" : "Contact the Atelier"}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            {isVi
              ? "Đội ngũ tư vấn bánh tiệc, yêu cầu không dị ứng và chăm sóc đơn hàng luôn sẵn sàng phản hồi trong giờ làm việc."
              : "Our patisserie advisors are available daily for celebration inquiries, allergen accommodations, and order assistance."}
          </p>

          <div className="mt-10 space-y-5 border-t border-border pt-8 text-sm text-ink-muted">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-accent-strong" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-ink">
                  {isVi ? "Địa chỉ xưởng & nhận bánh" : "Atelier & Pickup Address"}
                </p>
                <p className="mt-0.5">{tBrand("address")}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 text-accent-strong" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-ink">
                  {isVi ? "Giờ mở cửa" : "Opening Hours"}
                </p>
                <p className="mt-0.5">{tBrand("hours")}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-accent-strong" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-ink">Hotline</p>
                <p className="mt-0.5">{tBrand("phone")}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-accent-strong" strokeWidth={1.5} />
              <div>
                <p className="font-medium text-ink">Email</p>
                <p className="mt-0.5">{tBrand("email")}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-surface p-6 sm:p-10 lg:col-span-7">
          <h2 className="font-editorial text-3xl text-ink">
            {isVi ? "Gửi yêu cầu hỗ trợ hoặc tư vấn bánh" : "Send a Support or Bespoke Inquiry"}
          </h2>

          {sent ? (
            <div className="mt-6 bg-secondary-soft p-6 text-secondary-strong">
              <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
              <p className="mt-3 text-base font-medium">
                {isVi
                  ? "Chúng tôi đã tiếp nhận tin nhắn của bạn!"
                  : "We have received your message!"}
              </p>
              <p className="mt-1 text-sm">
                {isVi
                  ? "Yêu cầu đã được lưu vào hệ thống chăm sóc khách hàng và nhân viên xưởng sẽ phản hồi sớm."
                  : "Your inquiry has been logged in our atelier desk and our team will respond shortly."}
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-4 text-xs font-medium underline"
              >
                {isVi ? "Gửi tin nhắn khác" : "Send another inquiry"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-ink">
                    {isVi ? "Họ và tên *" : "Full Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-ink">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-ink">
                    {isVi ? "Số điện thoại" : "Phone Number"}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-ink">
                    {isVi ? "Mã đơn hàng (nếu có)" : "Order Number (optional)"}
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="MDC-..."
                    className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-ink">
                  {isVi ? "Chủ đề *" : "Subject *"}
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink">
                  {isVi ? "Nội dung chi tiết *" : "Message *"}
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-ink px-7 py-3 text-sm font-medium text-bg transition-colors hover:bg-accent-strong disabled:opacity-50"
              >
                {submitting
                  ? isVi
                    ? "Đang gửi..."
                    : "Sending..."
                  : isVi
                  ? "Gửi yêu cầu"
                  : "Send Inquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
