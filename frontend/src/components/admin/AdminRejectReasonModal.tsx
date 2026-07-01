"use client";

export type ModerationAction = "reject" | "request_changes";

interface Props {
  open: boolean;
  action: ModerationAction;
  reason: string;
  onReasonChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

const COPY: Record<ModerationAction, { title: string; confirm: string; placeholder: string }> = {
  reject: {
    title: "Lý do từ chối",
    confirm: "Xác nhận từ chối",
    placeholder: "Nhập lý do từ chối tin (tối thiểu 5 ký tự)",
  },
  request_changes: {
    title: "Yêu cầu seller sửa tin",
    confirm: "Gửi yêu cầu sửa",
    placeholder: "Mô tả nội dung cần seller chỉnh sửa (tối thiểu 5 ký tự)",
  },
};

export default function AdminRejectReasonModal({
  open,
  action,
  reason,
  onReasonChange,
  onConfirm,
  onCancel,
  loading,
}: Props) {
  if (!open) return null;

  const copy = COPY[action];

  return (
    <div className="admin-modal-overlay" role="dialog" aria-modal="true">
      <div className="admin-modal">
        <h3>{copy.title}</h3>
        <textarea
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          rows={4}
          placeholder={copy.placeholder}
        />
        <div className="admin-modal__actions">
          <button type="button" className="admin-btn admin-btn--outline" onClick={onCancel}>
            Hủy
          </button>
          <button
            type="button"
            className={`admin-btn ${action === "reject" ? "admin-btn--danger" : "admin-btn--muted"}`}
            onClick={onConfirm}
            disabled={loading || reason.trim().length < 5}
          >
            {copy.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
