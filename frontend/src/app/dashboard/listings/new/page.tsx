"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, parseVndPrice } from "@/lib/api";
import { getToken } from "@/lib/auth";
import {
  PROVINCES,
  CarBrand,
  CarModel,
  ListingPackage,
  PaymentInitResult,
  CONDITION_LABELS,
  TRANSMISSION_LABELS,
  FUEL_LABELS,
  BODY_TYPE_LABELS,
  CarCondition,
  Transmission,
  FuelType,
  BodyTypeKey,
  AiListingContext,
} from "@/lib/types";
import PackageCard from "@/components/payments/PackageCard";
import QuotaExceededAlert from "@/components/payments/QuotaExceededAlert";
import ListingAiAssist, { snapshotFromForm } from "@/components/listings/ListingAiAssist";

export default function NewListingPage() {
  const router = useRouter();
  const [brands, setBrands] = useState<CarBrand[]>([]);
  const [models, setModels] = useState<CarModel[]>([]);
  const [brandId, setBrandId] = useState("");
  const [listingId, setListingId] = useState<number | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [quotaError, setQuotaError] = useState<{ message: string; code?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"form" | "images" | "package" | "done">("form");
  const [listingPackages, setListingPackages] = useState<ListingPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<string>("tin-thuong");
  const [paymentResult, setPaymentResult] = useState<PaymentInitResult | null>(null);
  const [contactPhone, setContactPhone] = useState<string | null>(null);
  const [savedFormSnapshot, setSavedFormSnapshot] = useState<AiListingContext | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api.getBrands().then(setBrands);
    api.me().then((u) => setContactPhone(u.phone ?? null)).catch(() => {});
  }, [router]);

  useEffect(() => {
    if (brandId) {
      api.getModels(Number(brandId)).then(setModels);
    } else {
      setModels([]);
    }
  }, [brandId]);

  const getAiSnapshot = useCallback((): AiListingContext => {
    if (formRef.current) {
      return snapshotFromForm(formRef.current, brands, models, {
        image_count: images.length,
        contact_phone: contactPhone,
      });
    }
    return {
      ...savedFormSnapshot,
      image_count: images.length,
      contact_phone: contactPhone,
    };
  }, [brands, models, images.length, contactPhone, savedFormSnapshot]);

  const applyAiContent = useCallback((data: { title?: string; description?: string }) => {
    const form = formRef.current;
    if (!form) return;
    if (data.title) {
      const el = form.elements.namedItem("title") as HTMLInputElement | null;
      if (el) el.value = data.title;
    }
    if (data.description) {
      const el = form.elements.namedItem("description") as HTMLTextAreaElement | null;
      if (el) el.value = data.description;
    }
  }, []);

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setQuotaError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const price = parseVndPrice(form.get("price"));
    if (!Number.isFinite(price) || price <= 0) {
      setError("Giá xe không hợp lệ");
      setLoading(false);
      return;
    }
    try {
      if (formRef.current) {
        setSavedFormSnapshot(
          snapshotFromForm(formRef.current, brands, models, {
            image_count: 0,
            contact_phone: contactPhone,
          }),
        );
      }
      const reg = form.get("registration_status") as string;
      const maint = form.get("maintenance_history_status") as string;
      const bodyType = form.get("body_type") as string;
      const trim = form.get("trim") as string;
      const listing = await api.createListing({
        brand_id: Number(form.get("brand_id")),
        model_id: Number(form.get("model_id")),
        title: form.get("title"),
        description: form.get("description") || null,
        year: Number(form.get("year")),
        price,
        mileage: form.get("mileage") ? Number(form.get("mileage")) : null,
        condition: form.get("condition"),
        transmission: form.get("transmission"),
        fuel_type: form.get("fuel_type"),
        province: form.get("province"),
        color: form.get("color") || null,
        ...(trim ? { trim } : {}),
        ...(bodyType ? { body_type: bodyType } : {}),
        ...(reg ? { registration_status: reg } : {}),
        ...(maint ? { maintenance_history_status: maint } : {}),
      });
      setListingId(listing.id);
      setStep("images");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setQuotaError({ message: err.message, code: err.code });
      } else {
        setError(err instanceof ApiError ? err.message : "Tạo tin thất bại");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!listingId || images.length === 0) {
      setError("Vui lòng chọn ít nhất 1 ảnh");
      return;
    }
    setError("");
    setQuotaError(null);
    setLoading(true);
    try {
      for (let i = 0; i < images.length; i++) {
        await api.uploadImage(listingId, images[i], i === 0);
      }
      const pkgs = await api.getListingPackages();
      setListingPackages(pkgs);
      setStep("package");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setQuotaError({ message: err.message, code: err.code });
      } else {
        setError(err instanceof ApiError ? err.message : "Tải ảnh thất bại");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitWithPackage = async () => {
    if (!listingId) return;
    setError("");
    setQuotaError(null);
    setLoading(true);
    try {
      const pay = await api.purchasePackage(selectedPackage, listingId);
      setPaymentResult(pay);
      if (pay.status === "completed" || pay.status === "pending") {
        await api.submitListing(listingId);
        setStep("done");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gửi duyệt thất bại");
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-green-600">Đã gửi duyệt!</h1>
        <p className="mt-2 text-gray-600">Tin đăng của bạn đang chờ admin duyệt.</p>
        {paymentResult?.payment_code && (
          <p className="mt-2 text-sm text-amber-700">
            Mã thanh toán: <strong>{paymentResult.payment_code}</strong> — Vui lòng chuyển khoản để kích hoạt gói.
          </p>
        )}
        <button
          onClick={() => router.push("/dashboard")}
          className="mt-6 rounded bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
        >
          Về dashboard
        </button>
      </div>
    );
  }

  if (step === "images") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold">Tải ảnh xe</h1>
        <p className="mt-1 text-sm text-gray-500">Ảnh đầu tiên sẽ là ảnh đại diện</p>
        {quotaError && <QuotaExceededAlert className="mt-4" message={quotaError.message} code={quotaError.code} />}
        {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setImages(Array.from(e.target.files || []))}
          className="mt-4 w-full"
        />
        {images.length > 0 && (
          <p className="mt-2 text-sm text-gray-600">Đã chọn {images.length} ảnh</p>
        )}
        <div className="mt-6">
          <ListingAiAssist getSnapshot={getAiSnapshot} onApply={applyAiContent} />
        </div>
        <button
          onClick={handleUpload}
          disabled={loading}
          className="mt-6 w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Đang tải ảnh..." : "Tiếp tục chọn gói"}
        </button>
      </div>
    );
  }

  if (step === "package") {
    return (
      <div className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-bold">Chọn gói đăng tin</h1>
        <p className="mt-1 text-sm text-gray-500">Gói tin thường bắt buộc trước khi gửi duyệt</p>
        {quotaError && <QuotaExceededAlert className="mt-4" message={quotaError.message} code={quotaError.code} />}
        {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 space-y-3">
          {listingPackages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              selected={selectedPackage === pkg.slug}
              onSelect={() => setSelectedPackage(pkg.slug)}
            />
          ))}
        </div>
        <button
          onClick={handleSubmitWithPackage}
          disabled={loading || !selectedPackage}
          className="mt-6 w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Đang xử lý..." : "Thanh toán & gửi duyệt"}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">Đăng tin xe mới</h1>
      {quotaError && <QuotaExceededAlert className="mt-4" message={quotaError.message} code={quotaError.code} />}
      {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <form ref={formRef} onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium">Tiêu đề *</label>
          <input name="title" required className="mt-1 w-full rounded border px-3 py-2" placeholder="VD: Toyota Camry 2.5 2022" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Hãng xe *</label>
            <select
              name="brand_id"
              required
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
            >
              <option value="">Chọn hãng</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Dòng xe *</label>
            <select name="model_id" required className="mt-1 w-full rounded border px-3 py-2" disabled={!brandId}>
              <option value="">Chọn dòng</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium">Năm *</label>
            <input name="year" type="number" required min={1990} max={2030} className="mt-1 w-full rounded border px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">Giá (VND) *</label>
            <input
              name="price"
              type="text"
              inputMode="numeric"
              required
              placeholder="VD: 302000000"
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Km đã đi</label>
            <input name="mileage" type="number" min={0} className="mt-1 w-full rounded border px-3 py-2" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium">Tình trạng *</label>
            <select name="condition" required className="mt-1 w-full rounded border px-3 py-2">
              {(Object.keys(CONDITION_LABELS) as CarCondition[]).map((c) => (
                <option key={c} value={c}>{CONDITION_LABELS[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Hộp số *</label>
            <select name="transmission" required className="mt-1 w-full rounded border px-3 py-2">
              {(Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((t) => (
                <option key={t} value={t}>{TRANSMISSION_LABELS[t]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Nhiên liệu *</label>
            <select name="fuel_type" required className="mt-1 w-full rounded border px-3 py-2">
              {(Object.keys(FUEL_LABELS) as FuelType[]).map((f) => (
                <option key={f} value={f}>{FUEL_LABELS[f]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Tỉnh/Thành *</label>
            <select name="province" required className="mt-1 w-full rounded border px-3 py-2">
              <option value="">Chọn tỉnh/thành</option>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Màu sắc</label>
            <input name="color" className="mt-1 w-full rounded border px-3 py-2" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Phiên bản / trim</label>
            <input name="trim" className="mt-1 w-full rounded border px-3 py-2" placeholder="VD: 2.5Q" />
          </div>
          <div>
            <label className="block text-sm font-medium">Kiểu dáng</label>
            <select name="body_type" className="mt-1 w-full rounded border px-3 py-2">
              <option value="">—</option>
              {(Object.keys(BODY_TYPE_LABELS) as BodyTypeKey[]).map((b) => (
                <option key={b} value={b}>{BODY_TYPE_LABELS[b]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Giấy tờ / đăng kiểm</label>
            <select name="registration_status" className="mt-1 w-full rounded border px-3 py-2">
              <option value="">Chưa cập nhật</option>
              <option value="valid">Còn hạn</option>
              <option value="expired">Hết hạn</option>
              <option value="pending">Đang làm</option>
              <option value="not_registered">Chưa đăng ký</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Lịch sử bảo dưỡng</label>
            <select name="maintenance_history_status" className="mt-1 w-full rounded border px-3 py-2">
              <option value="">Chưa cập nhật</option>
              <option value="available">Có sổ/bảo dưỡng</option>
              <option value="not_available">Không có</option>
              <option value="unknown">Chưa rõ</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Mô tả</label>
          <textarea name="description" rows={4} className="mt-1 w-full rounded border px-3 py-2" />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Đang tạo..." : "Tiếp tục tải ảnh"}
        </button>
        </form>

        <ListingAiAssist getSnapshot={getAiSnapshot} onApply={applyAiContent} />
      </div>
    </div>
  );
}
