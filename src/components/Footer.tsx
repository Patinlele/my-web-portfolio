"use client";

import Link from "next/link";
import { profile } from "@/data/portfolio";
import { useSite } from "./SiteProvider";

export default function Footer() {
  const { t } = useSite();

  return (
    <footer className="border-t border-line py-12 text-sm">
      <div className="site-container flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Link href="/" className="text-base font-bold tracking-[-0.02em] text-fg">
            Made by Faathin
          </Link>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-muted">
            <Link href="/#karya" className="transition-colors hover:text-fg">{t.nav.work}</Link>
            <Link href="/#pengalaman" className="transition-colors hover:text-fg">{t.nav.experience}</Link>
            <Link href="/#playground" className="transition-colors hover:text-fg">{t.nav.playground}</Link>
            <Link href="/about" className="transition-colors hover:text-fg">{t.nav.about}</Link>
            <Link href="/privasi" className="transition-colors hover:text-fg">{t.nav.privacy}</Link>
            <Link href="/syarat" className="transition-colors hover:text-fg">{t.nav.terms}</Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-muted">
          <a href={`mailto:${profile.email}`} className="transition-colors hover:text-fg">
            {profile.email}
          </a>
          <a href={profile.socials.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
            GitHub
          </a>
          <a href={profile.socials.linkedin} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
            LinkedIn
          </a>
          <a href={profile.socials.instagram} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}
