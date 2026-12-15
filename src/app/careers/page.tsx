import MissionStatement from "@/components/aboutComponents/MissionStatement";
import PhilosophySection from "@/components/aboutComponents/PhilosophySection";
import CardSection from "@/components/CareerComponents/CardSection";
import FormSection from "@/components/CareerComponents/FormSection";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { getJobs } from "@/data/jobs";
import { PAGE_METADATA } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = PAGE_METADATA.careers;

export default async function page() {
    const jobs = await getJobs();

    return (
        <div>
            <Header />
            <CardSection jobs={jobs} />
            <MissionStatement
                text={
                    <>
                        We&apos;re not building just any team.{' '} <br />
                        <span className="font-medium text-[#505153]">
                            We seek visionaries who <br className="hidden md:block" />
                            shape futures.
                        </span>
                    </>
                }
                imageSrc="/icons/mukund.svg"
                imageClassName="blur-lg"
            />


            <PhilosophySection
                heading={
                    <>
                        <span className="font-light">At <span className="font-medium"> Mukund  Realty</span> , meaningful work is shaped by people who value responsibility and approach every task with care. When the right individuals come together in a thoughtful setting, strong ideas take form and enduring value is created.</span>
                    </>
                }
                description={
                    <>
                        <span className="font-light">If this reflects how you prefer to work, we would be glad to connect.</span>
                    </>
                }
                imageSrc="/icons/mukund.svg"
            />

            <FormSection initialJobs={jobs} />
            <Footer />
        </div>
    );
}
