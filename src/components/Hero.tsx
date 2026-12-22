"use client";

import Link from "next/link";
import { useSite } from "./SiteProvider";

export default function Hero() {
  const { lang, t } = useSite();

  return (
    <section id="beranda" className="pt-28 pb-10 md:pt-48 md:pb-12">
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
          className="mt-6"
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
        </div>
      </div>
    </section>
  );
}
