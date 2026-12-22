"use client";

import { useEffect, useState, type FormEvent } from "react";
import { profile } from "@/data/portfolio";
import { useSite } from "./SiteProvider";
import { MagneticButton } from "./MagneticPill";
import { playSuccess } from "@/lib/sfx";

export default function Contact() {
  const { t, contactOpen, setContactOpen } = useSite();
  const [name, setName] = useState("");
  const [topicIdx, setTopicIdx] = useState(0);
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const activeTopic = t.contact.topics[topicIdx] ?? t.contact.topics[0];

  useEffect(() => {
    if (!contactOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setContactOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [contactOpen, setContactOpen]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const composedMessage = `Name: ${name.trim()}\nTopic: ${activeTopic}\n\n${notes.trim() || "Looking forward to connecting."}`;

    setStatus("sending");
    setFeedback("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          message: composedMessage,
          website: data.get("website"),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || t.contact.errorFallback);
      setName("");
      setEmail("");
      setNotes("");
      setStatus("success");
      playSuccess();
      setFeedback(t.contact.success);
    } catch (error) {
      setStatus("error");
      setFeedback(error instanceof Error ? error.message : t.contact.errorFallback);
    }
  }

  return (
    <div
      aria-hidden={!contactOpen}
      inert={!contactOpen}
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${
        contactOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div
        onClick={() => setContactOpen(false)}
        className="absolute inset-0 bg-[#140700]/45 backdrop-blur-[2px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.contact.label}
        data-open={contactOpen}
        className="contact-sheet absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col justify-between overflow-y-auto border-l border-line bg-bg p-7 text-fg shadow-2xl sm:p-10"
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-label">{t.contact.label}</span>
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              aria-label={t.contact.close}
              className="shelf-btn"
            >
              ×
            </button>
          </div>

          <form onSubmit={onSubmit} className="mt-10 space-y-7">
            <div className="text-[1.3rem] font-normal leading-[1.6] tracking-[-0.02em] text-fg sm:text-[1.42rem]">
              <span>{t.contact.part1}</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.contact.namePlaceholder}
                aria-label={t.contact.namePlaceholder}
                className="inline w-40 border-0 border-b border-line bg-transparent pb-0.5 text-fg outline-none transition-colors placeholder:text-muted/60 focus:border-fg"
              />
              <span>{t.contact.part2}</span>
              <span className="inline-flex flex-wrap gap-1.5 py-1 align-baseline">
                {t.contact.topics.map((item, idx) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopicIdx(idx)}
                    className={`btn-glow cursor-pointer rounded-full border px-3 py-0.5 text-sm font-medium transition-colors ${
                      topicIdx === idx
                        ? "border-fg bg-solid-bg text-solid-fg"
                        : "border-line text-muted hover:border-fg/40 hover:text-fg"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </span>
              <span>{t.contact.part3}</span>
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.contact.emailPlaceholder}
                aria-label={t.contact.emailPlaceholder}
                className="inline w-56 border-0 border-b border-line bg-transparent pb-0.5 text-fg outline-none transition-colors placeholder:text-muted/60 focus:border-fg"
              />
              <span>.</span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-muted">
                <label htmlFor="sheet-notes">{t.contact.notesLabel}</label>
                <span>{notes.length}/1300</span>
              </div>
              <textarea
                id="sheet-notes"
                rows={4}
                maxLength={1300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.contact.notesPlaceholder}
                className="mt-2.5 w-full resize-none rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-fg outline-none transition-colors placeholder:text-muted/60 focus:border-fg"
              />
            </div>

            <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
              <label htmlFor="sheet-website">Leave blank</label>
              <input id="sheet-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <MagneticButton
              type="submit"
              disabled={status === "sending"}
              className="w-full disabled:cursor-wait disabled:opacity-60"
            >
              {status === "sending" ? t.contact.sending : t.contact.send}
            </MagneticButton>

            {feedback && (
              <p
                role="status"
                aria-live="polite"
                className={`text-sm ${status === "error" ? "text-[#b42318]" : "text-muted"}`}
              >
                {feedback}
              </p>
            )}
          </form>
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-6 text-sm text-muted">
          <a href={`mailto:${profile.email}`} className="transition-colors hover:text-fg">
            {profile.email}
          </a>
          <a
            href={profile.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-fg"
          >
            LinkedIn ↗
          </a>
        </div>
      </aside>
    </div>
  );
}
