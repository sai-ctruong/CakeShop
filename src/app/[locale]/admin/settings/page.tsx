"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { formatDateTimeVn } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface SettingsRecord {
  storeName: string;
  phone: string;
  email: string;
  addressVi: string;
  addressEn: string;
  openingHoursVi: string;
  openingHoursEn: string;
  defaultDailyCapacity: number;
  rushOrderSurchargeVnd: number;
  depositThresholdVnd: number;
  depositPercentage: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  heroTitleVi: string;
  heroTitleEn: string;
  heroSubtitleVi: string;
  heroSubtitleEn: string;
}

interface AuditRow {
  id: string;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function AdminSettingsPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";

  const [settings, setSettings] = useState<SettingsRecord | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      setAuditLogs(data.auditLogs || []);
      setInquiries(data.inquiries || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "SETTINGS", ...settings }),
    });
    setSaving(false);
    setFeedback(
      res.ok
        ? isVi
          ? "Đã lưu cài đặt cửa hàng & nội dung trang chủ."
          : "Store settings and homepage copy updated."
        : "Update failed."
    );
    load();
  };

  const resolveInquiry = async (id: string) => {
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "INQUIRY",
        inquiryId: id,
        inquiryStatus: "RESOLVED",
      }),
    });
    load();
  };

  if (!settings) return <div className="h-64 animate-pulse bg-surface" />;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-ink">
        {isVi
          ? "Cài đặt cửa hàng, Nội dung, Hỗ trợ & Audit Logs"
          : "Store Settings, Content, Support & Audit Logs"}
      </h1>

      {feedback && (
        <div className="bg-secondary-soft px-4 py-2.5 text-xs font-medium text-secondary-strong">
          {feedback}
        </div>
      )}

      <form
        onSubmit={saveSettings}
        className="space-y-5 border border-border bg-surface p-6 text-xs"
      >
        <h2 className="text-base font-semibold text-ink">
          {isVi ? "Cấu hình cửa hàng & Nội dung Hero" : "Store & Content Configuration"}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-ink-muted">Hero Title (VI)</label>
            <input
              value={settings.heroTitleVi}
              onChange={(e) =>
                setSettings({ ...settings, heroTitleVi: e.target.value })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-ink-muted">Hero Title (EN)</label>
            <input
              value={settings.heroTitleEn}
              onChange={(e) =>
                setSettings({ ...settings, heroTitleEn: e.target.value })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-ink-muted">
              {isVi ? "Công suất mặc định / ngày" : "Default Daily Capacity"}
            </label>
            <input
              type="number"
              value={settings.defaultDailyCapacity}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultDailyCapacity: Number(e.target.value),
                })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="text-ink-muted">
              {isVi ? "Phụ phí đặt gấp (VND)" : "Rush Order Surcharge (VND)"}
            </label>
            <input
              type="number"
              value={settings.rushOrderSurchargeVnd}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  rushOrderSurchargeVnd: Number(e.target.value),
                })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="text-ink-muted">
              {isVi ? "Ngưỡng yêu cầu đặt cọc (VND)" : "Deposit Threshold (VND)"}
            </label>
            <input
              type="number"
              value={settings.depositThresholdVnd}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  depositThresholdVnd: Number(e.target.value),
                })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="text-ink-muted">
              {isVi ? "Tỷ lệ cọc (%)" : "Deposit Percentage (%)"}
            </label>
            <input
              type="number"
              min={10}
              max={100}
              value={settings.depositPercentage}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  depositPercentage: Number(e.target.value),
                })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="text-ink-muted">{isVi ? "Ngân hàng" : "Bank Name"}</label>
            <input
              value={settings.bankName}
              onChange={(e) =>
                setSettings({ ...settings, bankName: e.target.value })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2"
            />
          </div>
          <div>
            <label className="text-ink-muted">
              {isVi ? "Số tài khoản" : "Bank Account Number"}
            </label>
            <input
              value={settings.bankAccountNumber}
              onChange={(e) =>
                setSettings({ ...settings, bankAccountNumber: e.target.value })
              }
              className="mt-1 w-full border border-border bg-bg px-3 py-2"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-ink px-6 py-2.5 font-medium text-bg hover:bg-accent-strong"
        >
          {isVi ? "Lưu cài đặt" : "Save Settings"}
        </button>
      </form>

      {/* Support Inquiries */}
      <section className="border border-border bg-surface p-6 text-xs">
        <h2 className="text-base font-semibold text-ink">
          {isVi ? "Yêu cầu hỗ trợ từ khách hàng" : "Customer Support Inquiries"} ({inquiries.length})
        </h2>
        {inquiries.length === 0 ? (
          <p className="mt-3 text-ink-muted">
            {isVi ? "Chưa có yêu cầu hỗ trợ nào." : "No inquiries yet."}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="flex flex-wrap items-start justify-between gap-4 border border-border bg-bg p-4"
              >
                <div>
                  <p className="font-medium text-ink">
                    {inq.subject} · <span className="text-accent-strong">{inq.status}</span>
                  </p>
                  <p className="text-ink-muted">
                    {inq.name} ({inq.email}) · {formatDateTimeVn(inq.createdAt, locale)}
                  </p>
                  <p className="mt-1.5 text-ink">{inq.message}</p>
                </div>
                {inq.status !== "RESOLVED" && (
                  <button
                    type="button"
                    onClick={() => resolveInquiry(inq.id)}
                    className="border border-ink px-3 py-1 font-medium"
                  >
                    {isVi ? "Đánh dấu đã xử lý" : "Mark Resolved"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Audit Logs */}
      <section className="border border-border bg-surface p-6 text-xs">
        <h2 className="text-base font-semibold text-ink">
          Audit Logs ({auditLogs.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-ink-muted">
                <th className="py-2">Time</th>
                <th className="py-2">Actor</th>
                <th className="py-2">Action</th>
                <th className="py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 text-ink-soft">
                    {formatDateTimeVn(log.createdAt, locale)}
                  </td>
                  <td className="py-2 text-ink">
                    {log.actorEmail || "system"} ({log.actorRole || "—"})
                  </td>
                  <td className="py-2 font-medium text-ink">{log.action}</td>
                  <td className="py-2 text-ink-muted">
                    {log.entityType} {log.entityId ? `#${log.entityId.slice(-6)}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
