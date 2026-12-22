import type { Metadata } from "next";
import { profile } from "@/data/portfolio";
import AboutPageView from "@/components/AboutPageView";

export const metadata: Metadata = {
  title: `About — ${profile.name}`,
  description: profile.tagline,
};

export default function AboutPage() {
  return <AboutPageView />;
}
