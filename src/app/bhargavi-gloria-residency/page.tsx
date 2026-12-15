import { PAGE_METADATA } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = PAGE_METADATA.bhargavi;
// import MapSection from "@/components/contact/MapSection";
import NewHeader from "@/components/projectComponents/Rudraksh/features/NewHeader";
import CTASection from "@/components/projectComponents/Rudraksh/features/project/CTASection";
import ExperienceSection from "@/components/projectComponents/Rudraksh/features/project/ExperienceSection";
// import { Icons } from "@/components/projectComponents/Rudraksh/features/project/FeatureIcons";
import MapSection from "@/components/projectComponents/Rudraksh/MapSection";
// import PartnerSection from "@/components/projectComponents/Ashoka/PartnerSection";
import HighlivingSection from "@/components/projectComponents/Rudraksh/features/project/HighlivingSection";
import Footer from "@/components/layout/Footer";
import { CompletedHero } from "@/components/projectComponents/Rudraksh/features/project/CompletedHero";
import { MAP_DATA } from "./project-data";

export default function page() {
    return (
        <>
            <div className="">

                <NewHeader projectLink="/project-enquire?project=bhargavi" projectName="Bhargavi Gloria Residency" floorPlanPdf="/completedFloorplans/Bhargavi-FloorPlans.pdf" hideAmenities={true} />
                <CompletedHero title={<>Bhargavi <br className="hidden lg:block" /> Gloria Residency</>} subtitle="" variant="rightCentered" desktopImage="/images/bhargaviImages/heroDesk.webp" mobileImage="/images/bhargaviImages/heroMobile.png" pdfPath="/completedFloorplans/Bhargavi-FloorPlans.pdf" />
                {/* <ProjectHighLiving data={SECTION_DATA} /> */}
                <HighlivingSection
                    heading="Elevated Residential Living"
                    description="Welcome to Bhargavi Gloria Residency, a thoughtfully planned residential development that brings together comfort, functionality, and everyday convenience. Located in a well-connected neighbourhood, the project offers intelligently designed homes that cater to the needs of modern families. With practical layouts, quality construction, and dependable utilities, every element is crafted to enhance daily living. Essential amenities, sustainable systems, and a secure environment come together to create a balanced lifestyle where comfort and ease coexist seamlessly."
                    imageSrc="https://firebasestorage.googleapis.com/v0/b/mukund-website.firebasestorage.app/o/testmonials%20thumbnail%2Ffreepik__ultra-premium-photorealistic-3d-architectural-rend__45469%201%20(1).png?alt=media&token=68d22cd0-b635-47cf-a44c-93c8b544673a"
                    videoSrc="https://firebasestorage.googleapis.com/v0/b/mukund-website.firebasestorage.app/o/ProjectVideos%2FMGM_Rudraksh_FHD.mp4?alt=media&token=8e11695c-384c-431e-91f4-f5ace13790ab"
                    video={false}
                />
                {/* <AmenitiesSection data={AMENITIES_DATA}  /> */}
                {/* <FeaturesSection features={FEATURES} heading="Designed for Everyday Work" variant="left" completed={true} btnType="know" modalTitle="Bhargavi Gloria Residency" modalPoints={ftModal} /> */}

                <MapSection customMarkerImage="/icons/mapIcons/bhargaviIcon.svg" data={MAP_DATA} mainMarkerPosition={{ lat: 12.896839540060913, lng: 74.84863444232855 }} />
                <ExperienceSection titlePart1="Experiences that " titlePart2="Set the Standard" description="Testimonials from those who appreciate the uncompromising Mukund standard." />
                <CTASection title={<>Own a Home <br /> That Matters</>} subtitle={<>Experience comfort <br className="hidden md:block" /> crafted for you.</>} mobImg="/images/ctaImages/bhargaviMob.png" deskImg="/images/ctaImages/bhargaviDesk1.png" />
                <Footer />
            </div>
        </>
    );
}
