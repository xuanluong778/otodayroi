import PriceRangeBlock from "@/components/home/PriceRangeBlock";
import { PRICE_RANGES } from "@/lib/priceRanges";

export default function PriceRangeSections() {
  return (
    <section className="home-price-ranges" aria-labelledby="price-ranges-title">
      <h2 id="price-ranges-title" className="home-price-ranges__main-title">
        TIN BÁN XE THEO KHOẢNG GIÁ
      </h2>

      <PriceRangeBlock config={PRICE_RANGES["duoi-300-trieu"]} />
      <PriceRangeBlock config={PRICE_RANGES["300-500-trieu"]} />
    </section>
  );
}
