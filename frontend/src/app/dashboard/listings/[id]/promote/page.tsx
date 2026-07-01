"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PackageCard from "@/components/payments/PackageCard";
import { api, ApiError } from "@/lib/api";
import { ListingPackage, PaymentInitResult, SellerQuota } from "@/lib/types";

export default function PromoteListingPage({ params }: { params: { id: string } }) {
  const [packages, setPackages] = useState<ListingPackage[]>([]);
  const [quota, setQuota] = useState<SellerQuota | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PaymentInitResult | null>(null);

  useEffect(() => {
    Promise.all([api.getPromotionPackages(), api.getSellerQuota()])
      .then(([pkgs, q]) => {
        setPackages(pkgs);
        setQuota(q);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải gói thất bại"))
      .finally(() => setLoading(false));
  }, []);

  const boostSlug = "day-tin-3-ngay";
  const creditsLeft = quota?.quota.boost_credits_remaining ?? 0;

  const handlePurchase = async (useBoostCredit = false) => {
    if (!selected && !useBoostCredit) return;
    const slug = useBoostCredit ? boostSlug : selected!;
    setSubmitting(true);
    setError("");
    try {
      const res = await api.purchasePackage(slug, Number(params.id), useBoostCredit);
      setResult(res);
      if (useBoostCredit) {
        const q = await api.getSellerQuota();
        setQuota(q);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Kích hoạt gói thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="p-8 text-center">Đang tải...</p>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
        ← Về dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Đẩy tin / Nổi bật</h1>
      <p className="mt-1 text-sm text-gray-500">Chọn gói cho tin #{params.id}</p>

      {creditsLeft > 0 && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm">
          <p>
            Bạn còn <strong>{creditsLeft}</strong> lượt đẩy tin miễn phí trong tháng.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handlePurchase(true)}
            className="mt-2 rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Dùng 1 lượt đẩy tin 3 ngày
          </button>
        </div>
      )}

      {error && <div className="mt-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</div>}
      {result && (
        <div className="mt-4 rounded bg-green-50 p-4 text-sm text-green-800">
          <p className="font-semibold">{result.message}</p>
          {result.payment_code && (
            <p className="mt-2">
              Chuyển khoản nội dung: <strong>{result.payment_code}</strong>
            </p>
          )}
        </div>
      )}

      <div className="mt-6 space-y-3">
        {packages.map((pkg) => (
          <PackageCard
            key={pkg.id}
            pkg={pkg}
            selected={selected === pkg.slug}
            onSelect={() => setSelected(pkg.slug)}
          />
        ))}
      </div>

      <button
        type="button"
        disabled={!selected || submitting}
        onClick={() => handlePurchase(false)}
        className="mt-6 w-full rounded bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Đang xử lý..." : "Xác nhận mua gói"}
      </button>
    </div>
  );
}
