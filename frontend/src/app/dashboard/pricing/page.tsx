"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PackageCard from "@/components/payments/PackageCard";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { ListingPackage, PaymentInitResult } from "@/lib/types";

const SUBSCRIPTION_SLUGS = ["goi-free", "goi-basic-seller", "goi-salon-pro", "goi-salon-vip"];

const COMPARE_ROWS: { key: string; label: string; format?: (v: unknown) => string }[] = [
  { key: "max_active_listings", label: "Tin đăng tối đa" },
  { key: "max_images_per_listing", label: "Ảnh/tin" },
  { key: "monthly_boost_credits", label: "Đẩy tin/tháng" },
  {
    key: "can_use_lead_crm",
    label: "CRM lead",
    format: (v) => (v ? "Có" : "Không"),
  },
  {
    key: "can_create_salon_page",
    label: "Trang salon",
    format: (v) => (v ? "Có" : "Không"),
  },
  {
    key: "can_show_verified_badge",
    label: "Badge xác minh",
    format: (v) => (v ? "Có (admin duyệt)" : "Không"),
  },
  {
    key: "promotion_priority_level",
    label: "Ưu tiên hiển thị",
    format: (v) => (Number(v) > 0 ? `Cấp ${v}` : "Thường"),
  },
];

export default function PricingPage() {
  const [subscriptionPkgs, setSubscriptionPkgs] = useState<ListingPackage[]>([]);
  const [addonPkgs, setAddonPkgs] = useState<ListingPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PaymentInitResult | null>(null);
  const [buying, setBuying] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) return;
    Promise.all([api.getSubscriptionPackages(), api.getPromotionPackages()])
      .then(([subs, addons]) => {
        const ordered = SUBSCRIPTION_SLUGS.map(
          (slug) => subs.find((p) => p.slug === slug) ?? null,
        ).filter(Boolean) as ListingPackage[];
        setSubscriptionPkgs(ordered.length ? ordered : subs);
        setAddonPkgs(addons);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải gói thất bại"))
      .finally(() => setLoading(false));
  }, []);

  const comparePackages = useMemo(
    () => subscriptionPkgs.filter((p) => SUBSCRIPTION_SLUGS.includes(p.slug)),
    [subscriptionPkgs],
  );

  const buyPackage = async (slug: string) => {
    setBuying(slug);
    setError("");
    setResult(null);
    try {
      const res = await api.purchasePackage(slug);
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Mua gói thất bại");
    } finally {
      setBuying(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 text-center text-gray-500">
        Đang tải gói dịch vụ...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-10 md:py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gói dịch vụ</h1>
          <p className="mt-1 text-sm text-gray-500">Chọn gói phù hợp để đăng tin và quảng cáo hiệu quả</p>
        </div>
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
          ← Về dashboard
        </Link>
      </div>

      {error && <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</div>}
      {result && (
        <div className="mb-4 rounded bg-green-50 p-4 text-sm text-green-800">
          <p className="font-semibold">{result.message}</p>
          {result.payment_code && (
            <p className="mt-2">
              Mã chuyển khoản: <strong>{result.payment_code}</strong> — Số tiền:{" "}
              {result.amount.toLocaleString("vi-VN")}đ
            </p>
          )}
        </div>
      )}

      {comparePackages.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-semibold">So sánh gói đăng ký</h2>

          <div className="pricing-compare-mobile md:hidden">
            {comparePackages.map((pkg) => (
              <article key={pkg.id} className="pricing-compare-card">
                <div className="pricing-compare-card__head">
                  <h3 className="font-bold">{pkg.name}</h3>
                  <p className="text-red-600 font-semibold">
                    {pkg.price > 0 ? `${pkg.price.toLocaleString("vi-VN")}đ/tháng` : "Miễn phí"}
                  </p>
                </div>
                <ul className="pricing-compare-card__list">
                  {COMPARE_ROWS.map((row) => {
                    const val = pkg.features?.[row.key];
                    const text = row.format ? row.format(val) : String(val ?? "—");
                    return (
                      <li key={row.key}>
                        <span>{row.label}</span>
                        <strong>{text}</strong>
                      </li>
                    );
                  })}
                </ul>
                {pkg.slug !== "goi-free" && (
                  <button
                    type="button"
                    disabled={buying === pkg.slug}
                    onClick={() => buyPackage(pkg.slug)}
                    className="pricing-compare-card__buy"
                  >
                    {buying === pkg.slug ? "Đang xử lý..." : "Mua gói"}
                  </button>
                )}
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="p-3 text-left">Tính năng</th>
                {comparePackages.map((pkg) => (
                  <th key={pkg.id} className="p-3 text-center">
                    {pkg.name}
                    <div className="mt-1 font-normal text-red-600">
                      {pkg.price > 0 ? `${pkg.price.toLocaleString("vi-VN")}đ/tháng` : "Miễn phí"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.key} className="border-b">
                  <td className="p-3 font-medium text-gray-700">{row.label}</td>
                  {comparePackages.map((pkg) => {
                    const val = pkg.features?.[row.key];
                    const text = row.format ? row.format(val) : String(val ?? "—");
                    return (
                      <td key={pkg.id} className="p-3 text-center text-gray-600">
                        {text}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="p-3" />
                {comparePackages.map((pkg) => (
                  <td key={pkg.id} className="p-3 text-center">
                    {pkg.slug !== "goi-free" && (
                      <button
                        type="button"
                        disabled={buying === pkg.slug}
                        onClick={() => buyPackage(pkg.slug)}
                        className="rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {buying === pkg.slug ? "Đang xử lý..." : "Mua gói"}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          </div>
        </section>
      )}

      {addonPkgs.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold">Mua thêm quảng cáo</h2>
          <p className="mb-4 text-sm text-gray-500">
            Áp dụng cho tin đã duyệt — chọn tin trong mục Quản lý tin → Đẩy tin
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {addonPkgs.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        </section>
      )}

      {subscriptionPkgs.length === 0 && addonPkgs.length === 0 && (
        <p className="text-center text-gray-500">Chưa có gói dịch vụ.</p>
      )}
    </div>
  );
}
