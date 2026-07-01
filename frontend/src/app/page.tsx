import type { Metadata } from "next";
import BrandSection from "@/components/home/BrandSection";
import FeaturedSection from "@/components/home/FeaturedSection";
import HeroSection from "@/components/home/HeroSection";
import PriceRangeSections from "@/components/home/PriceRangeSections";
import QuickCards from "@/components/home/QuickCards";
import CarAdvisorBox from "@/components/advisor/CarAdvisorBox";
import { absoluteUrl, SITE_NAME, SITE_TAGLINE, DEFAULT_DESCRIPTION } from "@/lib/site";

export const metadata: Metadata = {
  title: `${SITE_NAME} - ${SITE_TAGLINE}`,
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: DEFAULT_DESCRIPTION,
    url: absoluteUrl("/"),
    type: "website",
  },
};

export default function HomePage() {
  return (
    <div className="home-page">
      <HeroSection />
      <CarAdvisorBox variant="home" />
      <QuickCards />
      <FeaturedSection />
      <BrandSection />
      <PriceRangeSections />
    </div>
  );
}
