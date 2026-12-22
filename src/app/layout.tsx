import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { profile } from "@/data/portfolio";
import { SiteProvider } from "@/components/SiteProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Contact from "@/components/Contact";
import CookieConsent from "@/components/CookieConsent";
import SnowScene from "@/components/SnowScene";
import "./globals.css";

const geist = Geist({
  variable: "--font-grotesk",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      "https://my-portfolio-ashy-nine-31.vercel.app"
  ),
  title: `Made by Faathin — ${profile.role}`,
  description: profile.tagline,
  keywords: [
    "portfolio",
    "multimedia",
    "web developer",
    "videografi",
    "fotografi",
    "drone",
  ],
  openGraph: {
    title: `${profile.name} — ${profile.role}`,
    description: profile.tagline,
    type: "website",
    locale: "id_ID",
    images: [{ url: profile.photo, alt: `Foto ${profile.name}` }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f5f2",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <SiteProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <Contact />
          <SnowScene />
          <CookieConsent />
        </SiteProvider>
      </body>
    </html>
  );
}
