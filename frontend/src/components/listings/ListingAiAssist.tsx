"use client";

import { useState } from "react";
import { api, ApiError, parseVndPrice } from "@/lib/api";
import type {
  AiGenerateDescriptionResult,
  AiListingContext,
  AiQualityScoreResult,
} from "@/lib/types";

interface Props {
  getSnapshot: () => AiListingContext;
  onApply: (data: { title?: string; description?: string }) => void;
}

export default function ListingAiAssist({ getSnapshot, onApply }: Props) {
  const [aiLoading, setAiLoading] = useState<"generate" | "score" | null>(null);
  const [aiError, setAiError] = useState("");
  const [highlights, setHighlights] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState<AiGenerateDescriptionResult | null>(null);
  const [scoreResult, setScoreResult] = useState<AiQualityScoreResult | null>(null);
  const [sellerHighlights, setSellerHighlights] = useState("");

  const buildPayload = (): AiListingContext => ({
    ...getSnapshot(),
    seller_highlights: sellerHighlights.trim() || null,
  });

  const handleGenerate = async () => {
    setAiLoading("generate");
    setAiError("");
    setDraft(null);
    setHighlights([]);
    setSuggestions([]);
    try {
      const result = await api.aiGenerateDescription(buildPayload());
      setDraft(result);
      setHighlights(result.highlights);
      setSuggestions(result.suggestions);
    } catch (err) {
      setAiError(err instanceof ApiError ? err.message : "Không thể tạo mô tả bằng AI");
    } finally {
      setAiLoading(null);
    }
  };

  const handleScore = async () => {
    setAiLoading("score");
    setAiError("");
    try {
      const result = await api.aiQualityScore(buildPayload());
      setScoreResult(result);
    } catch (err) {
      setAiError(err instanceof ApiError ? err.message : "Không thể chấm điểm tin đăng");
    } finally {
      setAiLoading(null);
    }
  };

  const handleApply = () => {
    if (!draft) return;
    onApply({
      title: draft.suggested_title || undefined,
      description: draft.description || undefined,
    });
  };

  const scoreColor =
    scoreResult && scoreResult.score >= 80
      ? "text-green-600"
      : scoreResult && scoreResult.score >= 60
        ? "text-blue-600"
        : scoreResult && scoreResult.score >= 40
          ? "text-amber-600"
          : "text-red-600";

  return (
    <aside className="listing-ai-assist rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4">
      <div className="listing-ai-assist__head">
        <h2 className="text-base font-semibold text-violet-900">AI hỗ trợ</h2>
        <p className="mt-1 text-xs text-violet-700/80">
          AI chỉ hỗ trợ viết nội dung — seller chịu trách nhiệm về tính chính xác của tin đăng.
        </p>
      </div>

      <div className="mt-3">
        <label className="block text-xs font-medium text-gray-600">
          Điểm nổi bật bạn muốn nhấn mạnh (tùy chọn)
        </label>
        <textarea
          value={sellerHighlights}
          onChange={(e) => setSellerHighlights(e.target.value)}
          rows={2}
          placeholder="VD: Nội thất da, camera 360, bảo dưỡng định kỳ tại hãng..."
          className="mt-1 w-full rounded border border-violet-100 px-3 py-2 text-sm"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={aiLoading !== null}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {aiLoading === "generate" ? "Đang viết..." : "Viết mô tả bằng AI"}
        </button>
        <button
          type="button"
          onClick={handleScore}
          disabled={aiLoading !== null}
          className="rounded-lg border border-violet-300 bg-white px-4 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-50"
        >
          {aiLoading === "score" ? "Đang chấm..." : "Chấm điểm tin đăng"}
        </button>
      </div>

      {aiError && (
        <p className="mt-3 rounded bg-red-50 p-2 text-xs text-red-600">{aiError}</p>
      )}

      {draft && (
        <div className="mt-4 rounded-lg border border-violet-100 bg-white p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">Gợi ý AI</p>
          {draft.suggested_title && (
            <p className="mt-2">
              <span className="font-medium text-gray-700">Tiêu đề: </span>
              {draft.suggested_title}
            </p>
          )}
          {draft.description && (
            <p className="mt-2 whitespace-pre-line text-gray-700">{draft.description}</p>
          )}
          {highlights.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-gray-600">
              {highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
          {suggestions.length > 0 && (
            <div className="mt-3 border-t pt-2">
              <p className="text-xs font-medium text-gray-500">Nên bổ sung:</p>
              <ul className="mt-1 list-disc pl-5 text-xs text-gray-600">
                {suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={handleApply}
            className="mt-3 rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Áp dụng mô tả
          </button>
        </div>
      )}

      {scoreResult && (
        <div className="mt-4 rounded-lg border border-violet-100 bg-white p-3">
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-bold ${scoreColor}`}>{scoreResult.score}</span>
            <span className="text-sm text-gray-500">/ 100 — {scoreResult.grade_label}</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs">
            {scoreResult.checklist.map((item) => (
              <li key={item.key} className="flex items-start gap-2">
                <span className={item.passed ? "text-green-600" : "text-gray-400"}>
                  {item.passed ? "✓" : "○"}
                </span>
                <span className="flex-1 text-gray-700">
                  {item.label}
                  <span className="text-gray-400">
                    {" "}
                    ({item.points}/{item.max_points})
                  </span>
                  {item.hint && (
                    <span className="mt-0.5 block text-amber-700">{item.hint}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

/** Read listing form fields into AI context. */
export function snapshotFromForm(
  form: HTMLFormElement,
  brands: { id: number; name: string }[],
  models: { id: number; name: string }[],
  extras: Pick<AiListingContext, "image_count" | "contact_phone"> = {},
): AiListingContext {
  const fd = new FormData(form);
  const brandId = Number(fd.get("brand_id"));
  const modelId = Number(fd.get("model_id"));
  const priceRaw = fd.get("price");
  const price = priceRaw ? parseVndPrice(priceRaw) : NaN;
  const mileageRaw = fd.get("mileage");
  const yearRaw = fd.get("year");

  return {
    brand_name: brands.find((b) => b.id === brandId)?.name ?? null,
    model_name: models.find((m) => m.id === modelId)?.name ?? null,
    trim: (fd.get("trim") as string) || null,
    year: yearRaw ? Number(yearRaw) : null,
    price: Number.isFinite(price) && price > 0 ? price : null,
    mileage: mileageRaw ? Number(mileageRaw) : null,
    province: (fd.get("province") as string) || null,
    fuel_type: (fd.get("fuel_type") as AiListingContext["fuel_type"]) || null,
    transmission: (fd.get("transmission") as AiListingContext["transmission"]) || null,
    body_type: (fd.get("body_type") as AiListingContext["body_type"]) || null,
    condition: (fd.get("condition") as AiListingContext["condition"]) || null,
    color: (fd.get("color") as string) || null,
    description: (fd.get("description") as string) || null,
    registration_status:
      (fd.get("registration_status") as AiListingContext["registration_status"]) || null,
    maintenance_history_status:
      (fd.get("maintenance_history_status") as AiListingContext["maintenance_history_status"]) ||
      undefined,
    ...extras,
  };
}
