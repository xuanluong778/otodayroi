"use client";

import { FormEvent, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { CarAdvisorResponse } from "@/lib/types";
import CarAdvisorResultCard from "./CarAdvisorResultCard";
import "@/styles/car-advisor.css";

const QUICK_PROMPTS = [
  "Tôi cần xe gia đình dưới 700 triệu",
  "Tôi muốn xe tiết kiệm xăng, đi phố, ngân sách 400 triệu",
  "Tôi cần xe 7 chỗ gầm cao",
  "Tôi cần xe cũ dưới 500 triệu",
];

interface Props {
  variant?: "home" | "search";
  defaultCollapsed?: boolean;
}

export default function CarAdvisorBox({ variant = "home", defaultCollapsed = false }: Props) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CarAdvisorResponse | null>(null);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const submit = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setError("Vui lòng mô tả nhu cầu của bạn (ít nhất 3 ký tự).");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setCollapsed(false);
    try {
      const res = await api.carAdvisor({ message: trimmed });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể tư vấn lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(message);
  };

  const handleQuickPrompt = (prompt: string) => {
    setMessage(prompt);
    submit(prompt);
  };

  return (
    <section
      className={`car-advisor car-advisor--${variant}${collapsed && !result && !loading ? " car-advisor--collapsed" : ""}`}
      aria-labelledby="car-advisor-title"
    >
      <div className="car-advisor__inner">
        <header className="car-advisor__header">
          <div>
            <p className="car-advisor__eyebrow">AI tư vấn</p>
            <h2 id="car-advisor-title" className="car-advisor__title">
              AI tư vấn chọn xe
            </h2>
            <p className="car-advisor__subtitle">
              Mô tả nhu cầu bằng tiếng Việt — hệ thống gợi ý xe đang rao bán trên Ôtô Đây Rồi.
            </p>
          </div>
          {variant === "search" && (
            <button
              type="button"
              className="car-advisor__toggle"
              onClick={() => setCollapsed((v) => !v)}
              aria-expanded={!collapsed}
            >
              {collapsed ? "Mở rộng" : "Thu gọn"}
            </button>
          )}
        </header>

        {(!collapsed || loading || result) && (
          <>
            <form className="car-advisor__form" onSubmit={handleSubmit}>
              <label htmlFor="car-advisor-input" className="sr-only">
                Mô tả nhu cầu chọn xe
              </label>
              <textarea
                id="car-advisor-input"
                className="car-advisor__input"
                rows={variant === "search" ? 2 : 3}
                placeholder="VD: Tôi cần xe gia đình 7 chỗ dưới 700 triệu ở Hà Nội..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={loading}
              />
              <button type="submit" className="car-advisor__submit" disabled={loading}>
                {loading ? "Đang tư vấn..." : "Nhận gợi ý"}
              </button>
            </form>

            <div className="car-advisor__quick" role="group" aria-label="Gợi ý nhanh">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="car-advisor__chip"
                  onClick={() => handleQuickPrompt(prompt)}
                  disabled={loading}
                >
                  {prompt.replace(/^Tôi (cần|muốn) /, "")}
                </button>
              ))}
            </div>

            {error && (
              <p className="car-advisor__error" role="alert">
                {error}
              </p>
            )}

            {loading && (
              <div className="car-advisor__loading" aria-live="polite">
                <div className="car-advisor__spinner" aria-hidden />
                <p>Đang phân tích nhu cầu và tìm xe phù hợp...</p>
              </div>
            )}

            {result && !loading && (
              <div className="car-advisor__result">
                <p className="car-advisor__summary">{result.summary}</p>

                {result.filter_labels.length > 0 && (
                  <div className="car-advisor__filters">
                    {result.filter_labels.map((label) => (
                      <span key={label} className="car-advisor__filter-tag">
                        {label}
                      </span>
                    ))}
                  </div>
                )}

                {result.recommendations.length > 0 ? (
                  <div className="car-advisor__grid">
                    {result.recommendations.map(({ listing, reason }) => (
                      <CarAdvisorResultCard key={listing.id} car={listing} reason={reason} />
                    ))}
                  </div>
                ) : (
                  <p className="car-advisor__empty">Chưa có tin phù hợp. Thử điều chỉnh yêu cầu hoặc xem gợi ý bên dưới.</p>
                )}

                {result.expand_suggestions.length > 0 && (
                  <div className="car-advisor__expand">
                    <p className="car-advisor__expand-title">Gợi ý mở rộng tìm kiếm</p>
                    <ul>
                      {result.expand_suggestions.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="car-advisor__disclaimer">{result.disclaimer}</p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
