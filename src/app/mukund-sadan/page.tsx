import { PAGE_METADATA } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = PAGE_METADATA.mukundSadan;
// import MapSection from "@/components/contact/MapSection";
import NewHeader from "@/components/projectComponents/Rudraksh/features/NewHeader";
import CTASection from "@/components/projectComponents/Rudraksh/features/project/CTASection";
import ExperienceSection from "@/components/projectComponents/Rudraksh/features/project/ExperienceSection";
import FeaturesSection from "@/components/projectComponents/Rudraksh/features/project/FeaturesSection";
// import { Icons } from "@/components/projectComponents/Rudraksh/features/project/FeatureIcons";
import MapSection from "@/components/projectComponents/Rudraksh/MapSection";
// import PartnerSection from "@/components/projectComponents/Ashoka/PartnerSection";
import HighlivingSection from "@/components/projectComponents/Rudraksh/features/project/HighlivingSection";
import Footer from "@/components/layout/Footer";
import { CompletedHero } from "@/components/projectComponents/Rudraksh/features/project/CompletedHero";
import { FEATURES, MAP_DATA } from "./project-data";

export default function page() {
    return (
        <>
            <div className="">

                <NewHeader projectLink="/project-enquire?project=mukund-sadhan" projectName="Mukund Sadan" floorPlanPdf="/completedFloorplans/MukundSadan-FloorPlans.pdf" amenitiesTarget="#features" />
                <CompletedHero title={<>Mukund Sadan</>} subtitle="" variant="rightCentered" desktopImage="/images/mukundSadanImages/heroDesk.webp" mobileImage="/images/mukundSadanImages/heroMobile.png" pdfPath="/completedFloorplans/MukundSadan-FloorPlans.pdf" />
                {/* <ProjectHighLiving data={SECTION_DATA} /> */}
                <HighlivingSection
                    heading="Refined Living in Every Detail"
                    description="Welcome to Mukund Sadan, a thoughtfully crafted residential address designed to bring together comfort, connectivity, and contemporary living. Located in the well-established neighbourhood of Kodailbail, the project offers carefully planned homes that balance functionality with a warm sense of belonging. With intelligently designed interiors, dependable infrastructure, and essential lifestyle amenities, Mukund Sadan creates a setting where daily life moves effortlessly. From secure premises and reliable utilities to shared spaces that foster community interaction, every element is aligned to deliver comfort, convenience, and harmonious urban living."
                    imageSrc="https://firebasestorage.googleapis.com/v0/b/mukund-website.firebasestorage.app/o/testmonials%20thumbnail%2Ffreepik__strict-building-lockpreserve-the-exact-same-buildi__57692%202.png?alt=media&token=88cf1821-5bd2-42df-b857-941cdbaa16e1"
                    videoSrc="https://firebasestorage.googleapis.com/v0/b/mukund-website.firebasestorage.app/o/ProjectVideos%2FMukund%20Sadan%20Walkthrough.mp4?alt=media&token=59618d1d-476d-4360-a238-a81e5b384422"
                />
                {/* <AmenitiesSection data={AMENITIES_DATA}  /> */}
                <FeaturesSection features={FEATURES} heading="Curated Amenities" variant="left" completed={true} id="features" />
<MapSection 
    customMarkerImage="/icons/mapIcons/mukundSadanIcon.svg" 
    data={MAP_DATA} 
    mainMarkerPosition={{ lat: 12.8765, lng: 74.8405 }} 
/>                <ExperienceSection titlePart1="Experiences that " titlePart2="Set the Standard" description="Testimonials from those who appreciate the uncompromising Mukund standard." />
                <CTASection title={<>Elevate Your <br /> Everyday</>} subtitle={<>Spaces that support your  <br className="hidden md:block" /> next chapter.</>} mobImg="/images/ctaImages/sadanMob.png" deskImg="/images/ctaImages/sadanDesk.png" />
                <Footer />
            </div>
        </>
    );
}
