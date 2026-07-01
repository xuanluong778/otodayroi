import Link from "next/link";
import type { CarListing } from "@/lib/types";
import CarCard from "@/components/CarCard";

interface Props {
  cars: CarListing[];
}

export default function SimilarCars({ cars }: Props) {
  if (cars.length === 0) return null;

  return (
    <section className="similar-cars" aria-labelledby="similar-cars-title">
      <div className="similar-cars__head">
        <h2 id="similar-cars-title" className="car-section-title">
          Xe tương tự
        </h2>
        <Link href="/cars" className="similar-cars__more">
          Xem thêm
        </Link>
      </div>
      <div className="similar-cars__grid">
        {cars.map((car) => (
          <CarCard key={car.id} car={car} />
        ))}
      </div>
    </section>
  );
}
