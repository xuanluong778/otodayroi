export const PRICE_UNDER_300M = 300_000_000;
export const PRICE_500M = 500_000_000;

export interface PriceRangeConfig {
  slug: string;
  sectionTitle: string;
  metaTitle: string;
  metaDescription: string;
  priceMin?: number;
  priceMax?: number;
  viewAllLabel: string;
  condition: "used";
}

export const PRICE_RANGES: Record<string, PriceRangeConfig> = {
  "duoi-300-trieu": {
    slug: "duoi-300-trieu",
    sectionTitle: "XE Ô TÔ CŨ DƯỚI 300 TRIỆU",
    metaTitle: "Tin bán ô tô cũ dưới 300 triệu",
    metaDescription: "Tìm mua ô tô cũ giá dưới 300 triệu đồng — tin đăng uy tín, giá minh bạch tại Ôtô Đây Rồi.",
    priceMax: PRICE_UNDER_300M - 1,
    viewAllLabel: "Xem tất cả tin bán ô tô dưới 300 triệu",
    condition: "used",
  },
  "300-500-trieu": {
    slug: "300-500-trieu",
    sectionTitle: "XE Ô TÔ CŨ 300 - 500 TRIỆU",
    metaTitle: "Tin bán ô tô cũ từ 300 - 500 triệu",
    metaDescription: "Tìm mua ô tô cũ giá từ 300 đến 500 triệu đồng — hàng ngàn tin đăng được kiểm duyệt.",
    priceMin: PRICE_UNDER_300M,
    priceMax: PRICE_500M,
    viewAllLabel: "Xem tất cả tin bán ô tô từ 300 - 500 triệu",
    condition: "used",
  },
  "duoi-500-trieu": {
    slug: "duoi-500-trieu",
    sectionTitle: "XE Ô TÔ CŨ DƯỚI 500 TRIỆU",
    metaTitle: "Tin bán ô tô cũ dưới 500 triệu",
    metaDescription: "Tìm mua ô tô cũ giá dưới 500 triệu — nhiều lựa chọn từ cá nhân và salon uy tín.",
    priceMax: 499_999_999,
    viewAllLabel: "Xem tất cả tin dưới 500 triệu",
    condition: "used",
  },
  "500-700-trieu": {
    slug: "500-700-trieu",
    sectionTitle: "XE Ô TÔ CŨ 500 - 700 TRIỆU",
    metaTitle: "Tin bán ô tô cũ từ 500 - 700 triệu",
    metaDescription: "Ô tô cũ tầm 500–700 triệu — sedan, SUV, MPV từ nhiều hãng.",
    priceMin: 500_000_000,
    priceMax: 700_000_000,
    viewAllLabel: "Xem tất cả tin 500 - 700 triệu",
    condition: "used",
  },
};

export function getPriceRange(slug: string): PriceRangeConfig | undefined {
  return PRICE_RANGES[slug];
}
