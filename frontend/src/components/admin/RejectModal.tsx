"use client";

interface Props {
  open: boolean;
  reason: string;
  onReasonChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export default function RejectModal({ open, reason, onReasonChange, onConfirm, onCancel, loading }: Props) {
  if (!open) return null;

  return (
    <div className="admin-modal-overlay" role="dialog" aria-modal="true">
      <div className="admin-modal">
        <h3>Lý do từ chối</h3>
        <textarea
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          rows={4}
          placeholder="Nhập lý do từ chối (tối thiểu 5 ký tự)"
        />
        <div className="admin-modal__actions">
          <button type="button" className="admin-btn admin-btn--outline" onClick={onCancel}>
            Hủy
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--danger"
            onClick={onConfirm}
            disabled={loading || reason.trim().length < 5}
          >
            Xác nhận từ chối
          </button>
        </div>
      </div>
    </div>
  );
}
