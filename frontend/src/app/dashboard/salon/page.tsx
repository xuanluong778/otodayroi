"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import VerifiedSalonBadge from "@/components/salon/VerifiedSalonBadge";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { BUSINESS_LICENSE_LABELS, PROVINCES, type Salon } from "@/lib/types";
import "@/styles/salon.css";

export default function SellerSalonEditPage() {
  const router = useRouter();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    zalo_phone: "",
    address: "",
    province: "",
    district: "",
    description: "",
  });

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api
      .getSellerSalon()
      .then((data) => {
        setSalon(data);
        if (data) {
          setForm({
            name: data.name || "",
            phone: data.phone || "",
            zalo_phone: data.zalo_phone || "",
            address: data.address || "",
            province: data.province || "",
            district: data.district || "",
            description: data.description || "",
          });
        }
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Tải hồ sơ salon thất bại"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const updated = await api.updateSellerSalon(form);
      setSalon(updated);
      setSuccess("Đã lưu hồ sơ salon. Hồ sơ sẽ được admin xem xét xác minh.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (kind: "logo" | "cover", file: File) => {
    setError("");
    try {
      const updated =
        kind === "logo" ? await api.uploadSalonLogo(file) : await api.uploadSalonCover(file);
      setSalon(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload thất bại");
    }
  };

  if (loading) return <div className="salon-edit"><p>Đang tải...</p></div>;

  return (
    <div className="salon-edit">
      <Link href="/dashboard" className="salon-edit__btn salon-edit__btn--outline" style={{ marginBottom: 16 }}>
        ← Bảng tin
      </Link>
      <h1 className="salon-edit__title">Hồ sơ salon</h1>
      <p className="salon-edit__status">
        {salon ? (
          <>
            Trạng thái: {BUSINESS_LICENSE_LABELS[salon.business_license_status]}
            {salon.is_verified && (
              <>
                {" "}
                · <VerifiedSalonBadge verified slug={salon.slug} />
              </>
            )}
          </>
        ) : (
          "Tạo hồ sơ salon để hiển thị trang riêng và đăng ký xác minh."
        )}
      </p>

      {error && <div className="admin-alert admin-alert--error" style={{ marginBottom: 12 }}>{error}</div>}
      {success && <div className="admin-alert" style={{ marginBottom: 12, background: "#ecfdf5", color: "#047857" }}>{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="salon-edit__card">
          <h2>Ảnh salon</h2>
          <div className="salon-edit__uploads">
            <div>
              <label className="salon-edit__field">
                <span>Logo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload("logo", f);
                  }}
                />
              </label>
              {salon?.logo_url && (
                <div className="salon-edit__preview salon-edit__preview--logo">
                  <img src={salon.logo_url} alt="" />
                </div>
              )}
            </div>
            <div>
              <label className="salon-edit__field">
                <span>Ảnh bìa</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload("cover", f);
                  }}
                />
              </label>
              {salon?.cover_url && (
                <div className="salon-edit__preview">
                  <img src={salon.cover_url} alt="" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="salon-edit__card">
          <h2>Thông tin salon</h2>
          <div className="salon-edit__grid">
            <div className="salon-edit__field">
              <label htmlFor="name">Tên salon *</label>
              <input
                id="name"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="salon-edit__field">
              <label htmlFor="phone">Hotline</label>
              <input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="salon-edit__field">
              <label htmlFor="zalo">Zalo</label>
              <input
                id="zalo"
                value={form.zalo_phone}
                onChange={(e) => setForm({ ...form, zalo_phone: e.target.value })}
              />
            </div>
            <div className="salon-edit__field">
              <label htmlFor="province">Tỉnh/thành</label>
              <select
                id="province"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
              >
                <option value="">Chọn tỉnh</option>
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="salon-edit__field">
              <label htmlFor="district">Quận/huyện</label>
              <input
                id="district"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
              />
            </div>
            <div className="salon-edit__field">
              <label htmlFor="address">Địa chỉ</label>
              <input
                id="address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="salon-edit__field">
              <label htmlFor="description">Mô tả salon</label>
              <textarea
                id="description"
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="salon-edit__actions">
          <button type="submit" className="salon-edit__btn salon-edit__btn--primary" disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu hồ sơ"}
          </button>
          {salon?.slug && (
            <Link href={`/salons/${salon.slug}`} className="salon-edit__btn salon-edit__btn--outline" target="_blank">
              Xem trang salon
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
