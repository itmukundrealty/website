import { Host_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import ScrollToTop from "@/components/ScrollToTop";
import GlobalWidgets from "@/components/common/GlobalWidgets";
import { FloorPlanModalProvider } from "@/context/FloorPlanModalContext";
import Script from "next/script";
import { PAGE_METADATA } from "@/lib/seo";

const hostGrotesk = Host_Grotesk({
  variable: "--font-host-grotesk",
  subsets: ["latin"],
});

export const metadata = PAGE_METADATA.home;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${hostGrotesk.variable} ${hostGrotesk.className} antialiased`}
      >
        <Script src="/smoothScroll.js"/>
        <FloorPlanModalProvider>
          <ScrollToTop />
          <GlobalWidgets />
            {children}
        </FloorPlanModalProvider>
      </body>
    </html>
  );
}
