import CraftedForMomentsSection from "@/components/sections/CraftedForMomentsSection";
import DesignedForMatters from "@/components/sections/DesignedForMatters";
import ExperienceStandardSection from "@/components/sections/ExperienceStandardSection";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import LandmarkSection from "@/components/sections/LandmarkSection";
import PrinciplesSection from "@/components/sections/PrinciplesSection";
import Script from "next/script";
import InsightsSection from "@/components/sections/InsightsSection";
import NewLandingHero from "@/components/sections/NewLandingHero";
import { getCachedBlogs, getCachedTestimonials } from "@/lib/server-api";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function Home() {
  const [blogs, testimonials] = await Promise.all([
    getCachedBlogs().catch(() => []),
    getCachedTestimonials().catch(() => []),
  ]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "name": "Mukund Realty",
    "url": SITE_URL,
    "description": "Mangalore-based real estate developer offering luxury and affordable residential and commercial projects.",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Suprabhath Building, Bejai Kapikad Road",
      "addressLocality": "Mangalore",
      "addressRegion": "Karnataka",
      "postalCode": "575004",
      "addressCountry": "IN"
    },
    "telephone": "+91 70909 33700"
  };

  return (
    <main className="min-h-screen bg-white">
      <Script
        id="schema-org"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header variant='light' />
      <NewLandingHero /> 
      <PrinciplesSection />
      <div className="mt-[8vh] lg:mt-[20vh]">
        <LandmarkSection />
      </div>

      {/* <PortfolioSection /> */}
      
      <ExperienceStandardSection initialTestimonials={testimonials} />

      <InsightsSection initialBlogs={blogs.slice(0, 3)} />
 
      <CraftedForMomentsSection />
      <DesignedForMatters />
      <Footer />
    </main> 
  );
}


