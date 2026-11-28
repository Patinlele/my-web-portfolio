import Link from "next/link";
import { profile } from "@/data/portfolio";
import { socialIconMap } from "./icons";

export default function Footer() {
  return (
    <footer className="bg-ink py-8 text-paper">
      <div className="section-shell">
        <div className="flex flex-col gap-6 border-b border-paper/15 pb-7 md:flex-row md:items-center md:justify-between">
          <p className="font-display text-3xl italic">Let&apos;s make something meaningful.</p>
          <div className="flex items-center gap-5">
            {Object.entries(socialIconMap).map(([key, { label, url, Icon }]) => url && (
              <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="text-paper/60 transition-colors hover:text-[#d9a189]">
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-paper/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {profile.name}</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/privasi" className="transition-colors hover:text-paper">Privasi</Link>
            <Link href="/syarat" className="transition-colors hover:text-paper">Syarat & ketentuan</Link>
            <a href="#beranda" className="transition-colors hover:text-paper">Kembali ke atas ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
