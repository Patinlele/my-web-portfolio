"use client";

import { useState } from "react";
import { profile } from "@/data/portfolio";
import Reveal from "./Reveal";

export default function Contact() {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  return (
    <section id="kontak" className="bg-paper py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="grid gap-8 border-t border-ink/20 pt-6 md:grid-cols-[0.32fr_1fr]">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">05 / Kontak</p>
          <div>
            <h2 className="display-title text-[clamp(3.2rem,7.5vw,7.5rem)]">Punya ide?<br /><span className="editorial-word text-accent">Mari wujudkan.</span></h2>
            <p className="mt-8 max-w-lg text-sm leading-7 text-muted md:text-base md:leading-8">
              Terbuka untuk proyek kreatif, kolaborasi digital, atau sekadar bertukar pikiran. Ceritakan idemu lewat email.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <a href={`mailto:${profile.email}?subject=Kolaborasi%20untuk%20Faathin`} className="group flex items-center gap-5 rounded-full bg-accent px-7 py-4 text-sm font-bold text-paper transition-transform hover:-translate-y-1">
                Kirim email <span className="text-xl transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden="true">↗</span>
              </a>
              <button type="button" onClick={copyEmail} className="min-h-11 border-b border-ink/30 text-xs font-semibold text-muted transition-colors hover:border-ink hover:text-ink">
                {copied ? "Email tersalin" : "Salin alamat email"}
              </button>
            </div>
            <a href={`mailto:${profile.email}`} className="mt-14 inline-block break-all border-b border-ink/20 pb-3 text-xl tracking-tight transition-colors hover:border-accent hover:text-accent sm:text-3xl">
              {profile.email}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
