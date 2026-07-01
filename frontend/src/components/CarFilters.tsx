"use client";

import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  BODY_TYPE_LABELS,
  CONDITION_LABELS,
  FUEL_FILTER_OPTIONS,
  PROVINCES,
  SELLER_TYPE_LABELS,
  TRANSMISSION_FILTER_OPTIONS,
  type BodyTypeKey,
  type CarBrand,
  type CarCondition,
} from "@/lib/types";
import {
  DEFAULT_FILTERS,
  PRICE_PRESETS,
  type CarSearchFilters,
} from "@/lib/searchFilters";

export type { CarSearchFilters };

interface Props {
  filters: CarSearchFilters;
  brands: CarBrand[];
  models: { id: number; name: string }[];
  onChange: (filters: CarSearchFilters) => void;
  onBrandChange: (brandId: string) => void;
  onClear?: () => void;
  compact?: boolean;
}

export function CarFilterForm({
  filters,
  brands,
  models,
  onChange,
  onBrandChange,
  onClear,
  compact = false,
}: Props) {
  const [localQ, setLocalQ] = useState(filters.q);

  useEffect(() => {
    setLocalQ(filters.q);
  }, [filters.q]);

  const update = <K extends keyof CarSearchFilters>(key: K, value: CarSearchFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  const setPricePreset = (presetId: string) => {
    if (filters.price_range === presetId) {
      onChange({ ...filters, price_range: "", price_min: "", price_max: "" });
      return;
    }
    onChange({ ...filters, price_range: presetId, price_min: "", price_max: "" });
  };

  const commitKeyword = () => {
    if (localQ !== filters.q) {
      onChange({ ...filters, q: localQ });
    }
  };

  return (
    <div className={`car-filter-form${compact ? " car-filter-form--compact" : ""}`}>
      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Từ khóa</label>
        <input
          type="search"
          placeholder="Tên xe, hãng, mô tả..."
          value={localQ}
          onChange={(e) => setLocalQ(e.target.value)}
          onBlur={commitKeyword}
          onKeyDown={(e) => e.key === "Enter" && commitKeyword()}
          className="car-filter-form__input"
        />
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Hãng xe</label>
        <select
          value={filters.brand_id}
          onChange={(e) => onBrandChange(e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả hãng</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Dòng xe</label>
        <select
          value={filters.model_id}
          onChange={(e) => update("model_id", e.target.value)}
          className="car-filter-form__select"
          disabled={!filters.brand_id}
        >
          <option value="">Tất cả dòng xe</option>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <span className="car-filter-form__label">Khoảng giá</span>
        <div className="car-filter-form__chips">
          {PRICE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`car-filter-form__chip${filters.price_range === p.id ? " is-active" : ""}`}
              onClick={() => setPricePreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="car-filter-form__row">
          <input
            type="number"
            placeholder="Giá từ (VNĐ)"
            value={filters.price_min}
            onChange={(e) => update("price_min", e.target.value)}
            onFocus={() => update("price_range", "")}
            className="car-filter-form__input"
          />
          <input
            type="number"
            placeholder="Giá đến (VNĐ)"
            value={filters.price_max}
            onChange={(e) => update("price_max", e.target.value)}
            onFocus={() => update("price_range", "")}
            className="car-filter-form__input"
          />
        </div>
      </div>

      <div className="car-filter-form__section">
        <span className="car-filter-form__label">Năm sản xuất</span>
        <div className="car-filter-form__row">
          <input
            type="number"
            placeholder="Từ"
            value={filters.year_min}
            onChange={(e) => update("year_min", e.target.value)}
            className="car-filter-form__input"
          />
          <input
            type="number"
            placeholder="Đến"
            value={filters.year_max}
            onChange={(e) => update("year_max", e.target.value)}
            className="car-filter-form__input"
          />
        </div>
      </div>

      <div className="car-filter-form__section">
        <span className="car-filter-form__label">Số km đã đi</span>
        <div className="car-filter-form__row">
          <input
            type="number"
            placeholder="Từ (km)"
            value={filters.mileage_min}
            onChange={(e) => update("mileage_min", e.target.value)}
            className="car-filter-form__input"
          />
          <input
            type="number"
            placeholder="Đến (km)"
            value={filters.mileage_max}
            onChange={(e) => update("mileage_max", e.target.value)}
            className="car-filter-form__input"
          />
        </div>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Tỉnh/thành</label>
        <select
          value={filters.province}
          onChange={(e) => update("province", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Kiểu dáng</label>
        <select
          value={filters.body_type}
          onChange={(e) => update("body_type", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {(Object.keys(BODY_TYPE_LABELS) as BodyTypeKey[]).map((bt) => (
            <option key={bt} value={bt}>
              {BODY_TYPE_LABELS[bt]}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Hộp số</label>
        <select
          value={filters.transmission}
          onChange={(e) => update("transmission", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {TRANSMISSION_FILTER_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Nhiên liệu</label>
        <select
          value={filters.fuel_type}
          onChange={(e) => update("fuel_type", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {FUEL_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Tình trạng</label>
        <select
          value={filters.condition}
          onChange={(e) => update("condition", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {(Object.keys(CONDITION_LABELS) as CarCondition[]).map((c) => (
            <option key={c} value={c}>
              {CONDITION_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section">
        <label className="car-filter-form__label">Người bán</label>
        <select
          value={filters.seller_type}
          onChange={(e) => update("seller_type", e.target.value)}
          className="car-filter-form__select"
        >
          <option value="">Tất cả</option>
          {(Object.keys(SELLER_TYPE_LABELS) as Array<keyof typeof SELLER_TYPE_LABELS>).map((s) => (
            <option key={s} value={s}>
              {SELLER_TYPE_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="car-filter-form__section car-filter-form__checks">
        <label className="car-filter-form__check">
          <input
            type="checkbox"
            checked={filters.featured_only === "1"}
            onChange={(e) => update("featured_only", e.target.checked ? "1" : "")}
          />
          <span>Tin nổi bật</span>
        </label>
        <label className="car-filter-form__check">
          <input
            type="checkbox"
            checked={filters.verified_only === "1"}
            onChange={(e) => update("verified_only", e.target.checked ? "1" : "")}
          />
          <span>Đã xác minh (không tai nạn/ngập)</span>
        </label>
      </div>

      {onClear && (
        <button type="button" className="car-filter-form__clear" onClick={onClear}>
          Xóa bộ lọc
        </button>
      )}
    </div>
  );
}

interface SheetProps extends Props {
  open: boolean;
  onClose: () => void;
  onApply: () => void;
  activeCount: number;
}

export function FilterBottomSheet({
  open,
  onClose,
  onApply,
  activeCount,
  ...formProps
}: SheetProps) {
  useBodyScrollLock(open);

  if (!open) return null;

  return (
    <div className="filter-sheet" role="dialog" aria-modal="true" aria-label="Bộ lọc tìm xe">
      <button type="button" className="filter-sheet__backdrop" onClick={onClose} aria-label="Đóng" />
      <div className="filter-sheet__panel">
        <div className="filter-sheet__handle" aria-hidden />
        <div className="filter-sheet__header">
          <h2>Lọc xe {activeCount > 0 ? `(${activeCount})` : ""}</h2>
          <button type="button" className="filter-sheet__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="filter-sheet__body">
          <CarFilterForm {...formProps} compact />
        </div>
        <div className="filter-sheet__footer">
          <button type="button" className="filter-sheet__btn filter-sheet__btn--ghost" onClick={() => formProps.onClear?.()}>
            Xóa bộ lọc
          </button>
          <button type="button" className="filter-sheet__btn filter-sheet__btn--primary" onClick={onApply}>
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CarFilters(props: Props) {
  return (
    <aside className="car-filters-sidebar">
      <div className="car-filters-sidebar__head">
        <h2>Bộ lọc</h2>
      </div>
      <CarFilterForm {...props} />
    </aside>
  );
}

export { DEFAULT_FILTERS };
