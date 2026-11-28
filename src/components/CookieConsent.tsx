"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
const STORAGE_KEY = "***";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("consent-change", callback);
  };
}

function getSnapshot() {
  try {
    return !window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return false; // localStorage diblokir — jangan tampilkan banner
  }
}

function getServerSnapshot() {
  return false; // di server belum tahu pilihan pengunjung
}

export default function CookieConsent() {
  const visible = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function decide(choice: "accepted" | "declined") {
    try {
      localStorage.setItem(STORAGE_KEY, `${choice}:${Date.now()}`);
      // Paksa React membaca ulang snapshot localStorage
      window.dispatchEvent(new Event("consent-change"));
    } catch {
      // abaikan
    }
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Persetujuan cookie"
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-4"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-sm border border-ink/10 bg-paper p-5 shadow-[0_12px_50px_rgba(32,33,29,0.15)] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] leading-relaxed text-ink">
          Situs ini hanya menyimpan pilihan cookie kamu di browser ini —
          tidak ada pelacak atau cookie pihak ketiga. Selengkapnya di{" "}
          <Link href="/privasi" className="text-accent underline underline-offset-4">
            Kebijakan Privasi
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center gap-4">
          <button
            type="button"
            onClick={() => decide("declined")}
            className="min-h-11 text-[13px] font-semibold text-muted hover:text-ink"
          >
            Tolak
          </button>
          <button
            type="button"
            onClick={() => decide("accepted")}
            className="min-h-11 rounded-full bg-ink px-5 py-2 text-[13px] font-bold text-paper transition-colors hover:bg-accent"
          >
            Terima
          </button>
        </div>
      </div>
    </div>
  );
}
