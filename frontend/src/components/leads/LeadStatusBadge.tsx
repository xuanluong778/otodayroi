import type { LeadStatus } from "@/lib/types";
import { LEAD_STATUS_LABELS } from "@/lib/types";

const STATUS_CLASS: Record<LeadStatus, string> = {
  new: "lead-badge--new",
  contacted: "lead-badge--contacted",
  negotiating: "lead-badge--negotiating",
  appointment: "lead-badge--appointment",
  sold: "lead-badge--sold",
  lost: "lead-badge--lost",
};

export default function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`lead-badge ${STATUS_CLASS[status]}`}>
      {LEAD_STATUS_LABELS[status]}
    </span>
  );
}
