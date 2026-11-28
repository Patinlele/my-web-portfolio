"use client";

import { useState, type FormEvent } from "react";
import { profile } from "@/data/portfolio";
import Reveal from "./Reveal";

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    setFeedback("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), message: data.get("message"), website: data.get("website") }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Pesan belum dapat dikirim.");
      form.reset();
      setStatus("success");
      setFeedback("Pesanmu berhasil dikirim. Terima kasih—aku akan membalas melalui email.");
    } catch (error) {
      setStatus("error");
      setFeedback(error instanceof Error ? error.message : "Pesan belum dapat dikirim. Silakan coba lagi.");
    }
  }

  return (
    <section id="kontak" className="bg-paper py-24 md:py-36">
      <div className="section-shell">
        <Reveal className="glass rounded-[36px] p-7 md:p-14">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">04 / Kontak</p>
          <div className="mt-8 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <h2 className="display-title text-[clamp(3.2rem,5.5vw,5.5rem)]">Punya ide?<br /><span className="editorial-word text-accent">Mari wujudkan.</span></h2>
              <p className="mt-7 max-w-md text-base leading-8 text-muted">
                Ceritakan proyek atau idemu. Pesan akan langsung masuk ke email saya, dan balasan akan dikirim ke alamat yang kamu tulis.
              </p>
              <a href={`mailto:${profile.email}`} className="mt-8 inline-block break-all border-b border-ink/20 pb-2 text-lg font-semibold tracking-tight transition-colors hover:border-accent hover:text-accent">
                {profile.email}
              </a>
            </div>
            <form onSubmit={sendMessage} className="space-y-5">
              <div>
                <label htmlFor="contact-email" className="mb-2 block text-sm font-semibold">Email kamu</label>
                <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="nama@email.com" className="min-h-14 w-full rounded-2xl border border-ink/12 bg-surface/65 px-5 text-base text-ink outline-none transition-all placeholder:text-muted/70 focus:border-accent focus:ring-4 focus:ring-accent/10" />
              </div>
              <div>
                <label htmlFor="contact-message" className="mb-2 block text-sm font-semibold">Pesan</label>
                <textarea id="contact-message" name="message" required minLength={10} maxLength={5000} rows={5} placeholder="Ceritakan ide, proyek, atau kolaborasi yang kamu inginkan..." className="w-full resize-y rounded-2xl border border-ink/12 bg-surface/65 px-5 py-4 text-base leading-7 text-ink outline-none transition-all placeholder:text-muted/70 focus:border-accent focus:ring-4 focus:ring-accent/10" />
              </div>
              <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
                <label htmlFor="contact-website">Jangan isi kolom ini</label>
                <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <button type="submit" disabled={status === "sending"} className="group flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-accent px-7 text-base font-semibold text-white transition-all hover:bg-[#0077ed] disabled:cursor-wait disabled:opacity-60">
                {status === "sending" ? "Mengirim..." : "Kirim pesan"}
                {status !== "sending" && <span className="text-xl transition-transform group-hover:translate-x-1" aria-hidden="true">↗</span>}
              </button>
              <p className={`min-h-6 text-sm leading-6 ${status === "success" ? "text-[#248a3d] dark:text-[#30d158]" : "text-muted"}`} role="status" aria-live="polite">{feedback}</p>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
