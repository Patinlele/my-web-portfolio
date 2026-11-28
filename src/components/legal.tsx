import Link from "next/link";
import type { ReactNode } from "react";

// Kerangka halaman legal (Privasi, ToS) — satu sumber supaya gaya konsisten.
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="bg-paper">
      <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
        <Link href="/" className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.12em] text-muted hover:text-ink">
          <span className="flex size-9 items-center justify-center rounded-full border border-ink font-display text-xl normal-case italic tracking-normal text-ink">f</span>
          Kembali ke portfolio
        </Link>
        <p className="mt-16 text-[10px] font-bold uppercase tracking-[0.2em] text-accent">Informasi legal</p>
        <h1 className="display-title mt-5 text-5xl md:text-7xl">{title}</h1>
        <p className="mt-5 text-xs text-muted">Terakhir diperbarui: {updated}</p>

        {/* Sesuaikan isi dengan data pribadimu sebelum dipublikasikan */}
        <div className="mt-14 space-y-10 border-t border-ink/20 pt-10">{children}</div>

        <p className="mt-14 border-t border-ink/20 pt-6 text-sm">
          <Link href="/" className="font-bold text-accent underline underline-offset-4">&larr; Kembali ke beranda</Link>
        </p>
      </div>
    </main>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-[-0.035em] text-ink">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-8 text-muted [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </div>
    </section>
  );
}
