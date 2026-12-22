import Link from "next/link";
import type { ReactNode } from "react";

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
    <main className="min-h-screen bg-bg text-fg">
      <div className="site-container max-w-3xl pb-20 pt-32 md:pb-24 md:pt-36">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-fg"
        >
          <span aria-hidden="true">←</span>
          <span>Made by Faathin</span>
        </Link>

        <p className="mt-14 text-base font-medium text-label">Informasi legal</p>
        <h1 className="hero-headline mt-3 text-fg">{title}</h1>
        <p className="mt-4 text-sm text-muted">Terakhir diperbarui: {updated}</p>

        <div className="mt-12 space-y-10 border-t border-line pt-10">{children}</div>

        <p className="mt-14 border-t border-line pt-6 text-sm">
          <Link href="/" className="font-medium text-fg underline underline-offset-4 transition-opacity hover:opacity-70">
            ← Kembali ke beranda
          </Link>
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
      <h2 className="article-title text-fg">{title}</h2>
      <div className="mt-3 space-y-4 text-[0.95rem] leading-[1.68] text-muted [&_a]:text-fg [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </div>
    </section>
  );
}
