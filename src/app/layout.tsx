import { Host_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import ScrollToTop from "@/components/ScrollToTop";
import GlobalWidgets from "@/components/common/GlobalWidgets";
import { FloorPlanModalProvider } from "@/context/FloorPlanModalContext";
import Script from "next/script";
import { INDEXABLE_PATHS } from "@/lib/site-paths";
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
      <head>
        <script defer src="/organic-leads.js" data-pages={[...INDEXABLE_PATHS, "/project-enquire"].join(",")} />
      </head>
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
