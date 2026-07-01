"use client";

import { useState } from "react";
import { api } from "@/lib/api";

interface Props {
  open: boolean;
  onClose: () => void;
  listingId: number;
  carTitle: string;
}

export default function ContactInterestModal({ open, onClose, listingId, carTitle }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(`Tôi quan tâm đến tin: ${carTitle}`);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.submitLead(listingId, {
        buyer_name: name,
        buyer_phone: phone,
        message,
      });
      setSent(true);
    } catch {
      setError("Gửi thất bại. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSent(false);
    setError("");
    onClose();
  };

  return (
    <div className="interest-modal" role="dialog" aria-modal="true" aria-labelledby="interest-title">
      <button type="button" className="interest-modal__backdrop" onClick={handleClose} aria-label="Đóng" />
      <div className="interest-modal__panel">
        <div className="interest-modal__header">
          <h2 id="interest-title">Gửi quan tâm</h2>
          <button type="button" className="interest-modal__close" onClick={handleClose}>
            ✕
          </button>
        </div>

        {sent ? (
          <div className="interest-modal__success">
            <p>Đã ghi nhận quan tâm của bạn!</p>
            <p className="interest-modal__hint">Người bán sẽ liên hệ sớm nhất có thể.</p>
            <button type="button" className="car-cta car-cta--interest" onClick={handleClose}>
              Đóng
            </button>
          </div>
        ) : (
          <form className="interest-modal__form" onSubmit={handleSubmit}>
            {error && <p className="interest-modal__error">{error}</p>}
            <label className="interest-modal__field">
              <span>Họ tên</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A"
              />
            </label>
            <label className="interest-modal__field">
              <span>Số điện thoại</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="090x xxx xxx"
              />
            </label>
            <label className="interest-modal__field">
              <span>Lời nhắn</span>
              <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
            <button type="submit" className="car-cta car-cta--interest car-cta--block" disabled={submitting}>
              {submitting ? "Đang gửi..." : "Gửi quan tâm"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
