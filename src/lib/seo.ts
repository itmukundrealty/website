import type { Metadata } from "next";

export const SITE_URL = "https://www.mukundmgmrealty.com";
export const DEFAULT_OG_IMAGE = "/og-images/home-og.png";

type PageMetadataOptions = {
  path: string;
  title: string;
  description: string;
  image?: string;
  robots?: Metadata["robots"];
};

export function createPageMetadata({
  path,
  title,
  description,
  image = DEFAULT_OG_IMAGE,
  robots,
}: PageMetadataOptions): Metadata {
  const canonicalUrl = new URL(path, SITE_URL).toString();
  const imageUrl = new URL(image, SITE_URL).toString();

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Mukund MGM Realty",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
    ...(robots ? { robots } : {}),
  };
}

export const PAGE_METADATA = {
  home: createPageMetadata({
    path: "/",
    title: "Real Estate Developer in Mangaluru | Mukund MGM Realty",
    description:
      "Mukund MGM Realty is a Mangaluru-based real estate developer offering residential and commercial projects designed for contemporary living and work.",
  }),
  about: createPageMetadata({
    path: "/about",
    title: "About Mukund MGM Realty | Mangaluru Real Estate Developer",
    description:
      "Learn about Mukund MGM Realty, a Mangaluru real estate developer creating considered residential and commercial spaces.",
  }),
  projects: createPageMetadata({
    path: "/projects",
    title: "Residential & Commercial Projects in Mangaluru | Mukund MGM Realty",
    description:
      "Explore residential and commercial projects by Mukund MGM Realty across Mangaluru, including new homes, workspaces, and completed developments.",
  }),
  rudraksh: createPageMetadata({
    path: "/rudraksh",
    title: "Rudraksh | 2 & 3 BHK Flats in Kottara, Mangaluru",
    description:
      "Explore Rudraksh by Mukund MGM Realty, with thoughtfully planned 2 and 3 BHK homes, lifestyle amenities, and floor plans in Kottara, Mangaluru.",
    image: "/og-images/rudraksh-og.png",
  }),
  kedar: createPageMetadata({
    path: "/kedar",
    title: "Kedar | 2 BHK Flats & Duplexes in Derebail, Mangaluru",
    description:
      "Discover Kedar by Mukund MGM Realty, offering 2 BHK flats and duplex homes with thoughtful layouts and amenities in Derebail, Mangaluru.",
  }),
  ashoka: createPageMetadata({
    path: "/ashoka-business-center",
    title: "Ashoka Business Center | Offices in Kapikad, Mangaluru",
    description:
      "Explore Ashoka Business Center by Mukund MGM Realty for thoughtfully planned offices and commercial workspaces in Kapikad, Mangaluru.",
  }),
  ajanta: createPageMetadata({
    path: "/ajanta-business-center",
    title: "Ajanta Business Center | Commercial Space in Mangaluru",
    description:
      "Explore Ajanta Business Center by Mukund MGM Realty, a commercial development designed for businesses in Mangaluru.",
  }),
  bhargavi: createPageMetadata({
    path: "/bhargavi-gloria-residency",
    title: "Bhargavi Gloria Residency | Homes in Mangaluru",
    description:
      "Discover Bhargavi Gloria Residency by Mukund MGM Realty, a residential development designed for comfortable living in Mangaluru.",
  }),
  evanna: createPageMetadata({
    path: "/evanna-homes",
    title: "Evanna Homes | Residential Project in Mangaluru",
    description:
      "Explore Evanna Homes by Mukund MGM Realty, a residential project designed around everyday comfort and long-term value in Mangaluru.",
  }),
  future: createPageMetadata({
    path: "/future",
    title: "Future | Mukund MGM Realty Projects in Mangaluru",
    description:
      "See the future-focused residential and commercial vision of Mukund MGM Realty in Mangaluru.",
  }),
  gokuldham: createPageMetadata({
    path: "/gokuldham",
    title: "Gokuldham | Residential Project in Mangaluru",
    description:
      "Discover Gokuldham by Mukund MGM Realty, a residential project planned for comfortable living in Mangaluru.",
  }),
  kailash: createPageMetadata({
    path: "/kailash",
    title: "Kailash | Residential Project in Mangaluru",
    description:
      "Explore Kailash by Mukund MGM Realty, a residential project created for contemporary living in Mangaluru.",
  }),
  kudva: createPageMetadata({
    path: "/kudva-grandeur",
    title: "Kudva's Grandeur | Commercial Space in Mangaluru",
    description:
      "Discover Kudva's Grandeur by Mukund MGM Realty, a commercial development planned for visibility, movement, and business value in Mangaluru.",
  }),
  madhuban: createPageMetadata({
    path: "/madhuban-apartments",
    title: "Madhuban Apartments | Homes in Mangaluru",
    description:
      "Explore Madhuban Apartments by Mukund MGM Realty, a residential project designed for everyday ease and comfortable living in Mangaluru.",
  }),
  mathura: createPageMetadata({
    path: "/mathura-residency",
    title: "Mathura Residency | Homes in Mangaluru",
    description:
      "Discover Mathura Residency by Mukund MGM Realty, a residential development designed for considered living in Mangaluru.",
  }),
  mukundSadan: createPageMetadata({
    path: "/mukund-sadan",
    title: "Mukund Sadan | Residential Project in Mangaluru",
    description:
      "Explore Mukund Sadan by Mukund MGM Realty, a residential project built around practical comfort and lasting value in Mangaluru.",
  }),
  nandadeep: createPageMetadata({
    path: "/nandadeep-apartments",
    title: "Nandadeep Apartments | Homes in Mangaluru",
    description:
      "Discover Nandadeep Apartments by Mukund MGM Realty, a residential development planned for comfortable living in Mangaluru.",
  }),
  nandagokul: createPageMetadata({
    path: "/nandagokul-apartments",
    title: "Nandagokul Apartments | Homes in Mangaluru",
    description:
      "Explore Nandagokul Apartments by Mukund MGM Realty, a residential project designed for everyday living in Mangaluru.",
  }),
  contact: createPageMetadata({
    path: "/contact",
    title: "Contact Mukund MGM Realty | Mangaluru Real Estate",
    description:
      "Contact Mukund MGM Realty to enquire about residential and commercial projects, floor plans, and site visits in Mangaluru.",
  }),
  insights: createPageMetadata({
    path: "/insights",
    title: "Real Estate Insights | Mukund MGM Realty",
    description:
      "Read real estate insights, project updates, and perspectives from Mukund MGM Realty.",
  }),
  insightLists: createPageMetadata({
    path: "/insight-lists",
    title: "Insights & Updates | Mukund MGM Realty",
    description:
      "Browse insights and updates from Mukund MGM Realty across residential, commercial, and real estate topics.",
  }),
  announcements: createPageMetadata({
    path: "/company-announcements",
    title: "Company Announcements | Mukund MGM Realty",
    description:
      "Read company announcements and updates from Mukund MGM Realty.",
  }),
  careers: createPageMetadata({
    path: "/careers",
    title: "Careers at Mukund MGM Realty | Join Our Mangaluru Team",
    description:
      "Explore career opportunities at Mukund MGM Realty and join the team creating residential and commercial spaces in Mangaluru.",
  }),
  privacyPolicy: createPageMetadata({
    path: "/privacy-policy",
    title: "Privacy Policy | Mukund MGM Realty",
    description:
      "Read the privacy policy for the Mukund MGM Realty website.",
  }),
  projectEnquire: createPageMetadata({
    path: "/project-enquire",
    title: "Project Enquiry | Mukund MGM Realty",
    description:
      "Send an enquiry to Mukund MGM Realty about a residential or commercial project in Mangaluru.",
    robots: {
      index: false,
      follow: false,
    },
  }),
} as const;
