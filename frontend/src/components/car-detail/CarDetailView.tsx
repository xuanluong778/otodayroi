"use client";

import { useEffect, useState } from "react";
import type { CarListing } from "@/lib/types";
import { trackCarEvent } from "@/lib/tracking";
import CarGallery from "./CarGallery";
import CarMainInfo from "./CarMainInfo";
import CarSpecsGrid from "./CarSpecsGrid";
import CarTrustInfo from "./CarTrustInfo";
import SimilarCars from "./SimilarCars";
import StickyMobileContactBar from "./StickyMobileContactBar";
import ContactInterestModal from "./ContactInterestModal";
import CarDetailBreadcrumb from "./CarDetailBreadcrumb";

interface Props {
  car: CarListing;
  similar: CarListing[];
}

export default function CarDetailView({ car, similar }: Props) {
  const [interestOpen, setInterestOpen] = useState(false);

  useEffect(() => {
    trackCarEvent(car.id, "view");
  }, [car.id]);

  const handlePhoneClick = () => trackCarEvent(car.id, "phone_click");
  const handleZaloClick = () => trackCarEvent(car.id, "zalo_click");

  return (
    <div className="car-detail-page">
      <CarDetailBreadcrumb car={car} />

      <div className="car-detail-page__hero">
        <div className="car-detail-page__gallery">
          <CarGallery images={car.images} title={car.title} />
        </div>
        <div className="car-detail-page__main">
          <CarMainInfo
            car={car}
            onPhoneClick={handlePhoneClick}
            onZaloClick={handleZaloClick}
            onInterestClick={() => setInterestOpen(true)}
          />
        </div>
      </div>

      <div className="car-detail-page__content">
        <CarSpecsGrid car={car} />

        {(car.description || car.address_text) && (
          <section className="car-description" aria-labelledby="car-desc-title">
            <h2 id="car-desc-title" className="car-section-title">
              Mô tả xe
            </h2>
            {car.description && (
              <div className="car-description__text">{car.description}</div>
            )}
            {car.address_text && (
              <p className="car-description__address">
                <strong>Địa chỉ xem xe:</strong> {car.address_text}
              </p>
            )}
          </section>
        )}

        <CarTrustInfo car={car} />
        <SimilarCars cars={similar} />
      </div>

      <StickyMobileContactBar
        car={car}
        onPhoneClick={handlePhoneClick}
        onZaloClick={handleZaloClick}
        onInterestClick={() => setInterestOpen(true)}
      />

      <ContactInterestModal
        open={interestOpen}
        onClose={() => setInterestOpen(false)}
        listingId={car.id}
        carTitle={car.title}
      />
    </div>
  );
}
