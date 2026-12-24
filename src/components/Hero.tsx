"use client";

import Link from "next/link";
import { useSite } from "./SiteProvider";
import SpandukCloth from "./SpandukCloth";

export default function Hero() {
  const { lang, t } = useSite();

  return (
    <section id="beranda" className="pb-12 pt-[74px] md:pb-16">
      {/* Full-page edge-to-edge stage with zero horizontal cropping */}
      <div className="mb-10 w-full md:mb-14">
        <SpandukCloth />
      </div>

      <div className="site-container">
        <h1 key={lang} className="hero-headline max-w-[780px] text-fg">
          {t.hero.words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="word-mask mr-[0.26em]">
              <span
                className="word-inner"
                style={{ animationDelay: `${idx * 34}ms` }}
              >
                {word}
              </span>
            </span>
          ))}
        </h1>

        <div
          className="mt-6 flex flex-col items-start gap-4"
          style={{
            animation: "word-up 0.7s cubic-bezier(0.165, 0.84, 0.44, 1) 0.48s both",
          }}
        >
          <Link
            href="/about"
            className="group inline-flex items-center gap-2.5 text-[0.95rem] text-muted transition-colors hover:text-fg"
          >
            <span className="flex size-5 items-center justify-center rounded-full border border-line text-[10px] transition-transform duration-300 group-hover:translate-x-0.5">
              →
            </span>
            <span>{t.hero.aboutLink}</span>
          </Link>

          <a
            href="/resume.pdf"
            download="Muhammad-Faathin-Naufal-Resume.pdf"
            className="pill-solid btn-glow inline-flex items-center gap-2.5 text-sm"
          >
            <svg
              viewBox="0 0 20 20"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 3.5v9.5m0 0l-3.5-3.5m3.5 3.5l3.5-3.5M4 15.5h12" />
            </svg>
            <span>{t.hero.downloadResume}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
