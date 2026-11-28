import Link from "next/link";
import { profile } from "@/data/portfolio";
import { socialIconMap } from "./icons";

export default function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-white/70 py-10 text-ink backdrop-blur-2xl">
      <div className="section-shell">
        <div className="flex flex-col gap-6 border-b border-ink/10 pb-7 md:flex-row md:items-center md:justify-between">
          <p className="text-2xl font-semibold tracking-[-0.04em]">Let&apos;s make something meaningful.</p>
          <div className="flex items-center gap-5">
            {Object.entries(socialIconMap).map(([key, { label, url, Icon }]) => url && (
              <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="text-muted transition-colors hover:text-accent">
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 text-[10px] font-medium text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {profile.name}</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/privasi" className="transition-colors hover:text-accent">Privasi</Link>
            <Link href="/syarat" className="transition-colors hover:text-accent">Syarat & ketentuan</Link>
            <a href="#beranda" className="transition-colors hover:text-accent">Kembali ke atas ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
