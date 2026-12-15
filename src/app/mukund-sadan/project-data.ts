import type { FeatureItem } from "@/components/projectComponents/Rudraksh/features/project/FeaturesSection";

export const FEATURES: FeatureItem[] = [

    { icon: "ChildrenPlay", label: "Children's Play Area" },
    { icon: "GamesArea", label: "Indoor Gaming Zone" },
    { icon: "Gymnasium", label: "Air Conditioned Gymnasium" },

    { icon: "JacuzziSauna", label: "Car Parking" },
    { icon: "Landscape", label: "Landscaped Leisure Areas" },

    { icon: "Generators", label: "24×7 Backup Generators" },
    { icon: "Waterpipe", label: "24x7 Water Supply" },
    { icon: "CCTV", label: "Security Surveillance with CCTV" },
    { icon: "Rainwater", label: "Rain Water Harvesting" },
    { icon: "Security", label: "Round-o-clock Security" },

];

export const MAP_DATA = [
    {
        key: "city",
        title: "Central Urban Address",
        icon: "/icons/citywideIcon.svg",
        points: [0],
        viewport: {
            center: { lat: 12.904891658303564, lng: 74.83737591311836 },
            zoom: 13
        }
    },
 {
        key: "it-education",
        title: "IT & Education",
        icon: "/icons/culturalIcon.svg",
        points: [144, 145, 146, 147, 148], // Vertex, Sharada, Expert, Canara Schools
        viewport: {
            center: { lat: 12.8765, lng: 74.8405 },
            zoom: 15
        }
    },
    {
        key: "essentials-healthcare",
        title: "Everyday Essentials & Healthcare",
        icon: "/icons/healthcareIcon.svg",
        points: [149, 150, 151, 152, 153], // Malls, Market, Yenepoya Hospital
        viewport: {
            center: { lat: 12.8765, lng: 74.8405 },
            zoom: 15
        }
    },
    {
        key: "nearby-places",
        title: "Nearby Places",
        icon: "/icons/citywideIcon.svg",
        points: [119, 124, 154, 155, 156, 157, 158, 159, 160], // Lalbagh, Pabbas, Hotels, Temples
        viewport: {
            center: { lat: 12.8765, lng: 74.8405 },
            zoom: 15
        }
    }
];

export const SECTION_DATA = [
    {
        id: "high-living",
        label: "Refined Residences",
        description: "Thoughtfully crafted homes with elegant design, quality finishes, and layouts that balance comfort with sophistication. Spacious interiors and practical planning create a warm, welcoming space for modern families. ",
        imageSrc: "/images/nandagokulImages/liv1.png"
    },
    {
        id: "kitchen",
        label: "Prime Location",
        description: "Everything is easily accessible thanks to its excellent connections to major city thoroughfares, workplaces, schools, and daily amenities. A well-chosen address that keeps you near the things that are most important while streamlining daily life. ",
        imageSrc: "/images/nandagokulImages/liv2.png"
    },
    {
        id: "rooftop",
        label: "Assured Living",
        description: "A secure, well-managed environment designed to offer peace of mind and a seamless living experience. Reliable infrastructure and essential systems support uninterrupted comfort every day.",
        imageSrc: "/images/nandagokulImages/liv3.png"
    },
    {
        id: "location",
        label: "Safe & Serene",
        description: "A calm residential setting that blends privacy, greenery, and a sense of quiet retreat from the city’s pace. An atmosphere thoughtfully created to nurture relaxation and harmonious community living.",
        imageSrc: "/images/nandagokulImages/liv4.png"
    }
];

export const AMENITIES_DATA = [
    {
        id: "kitchen",
        label: "Poolside Party Deck",
        subtitle: "",
        image: "/images/nandagokulImages/am1.png",
    },
    {
        id: "wellness",
        label: "Air-Conditioned Gymnasium",
        subtitle: "",
        image: "/images/nandagokulImages/am2.png",
    },
    {
        id: "lobby",
        label: "Kids Play Area",
        subtitle: "",
        image: "/images/nandagokulImages/am3.png",
    },
    {
        id: "pool",
        label: "Serene Surroundings",
        subtitle: "",
        image: "/images/nandagokulImages/am4.png",
    },
    {
        id: "gym",
        label: "Yoga Pavilion",
        subtitle: "",
        image: "/images/nandagokulImages/am5.png",
    },
    {
        id: "sky-deck",
        label: "Multipurpose Party Hall",
        subtitle: "",
        image: "/images/nandagokulImages/am6.png",
    }
];
