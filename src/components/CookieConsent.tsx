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
      <div className="glass mx-auto flex max-w-3xl flex-col gap-3 rounded-[24px] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
        <p className="text-[11px] leading-5 text-ink sm:text-[13px] sm:leading-relaxed">
          Situs ini hanya menyimpan pilihan cookie kamu di browser ini —
          tidak ada pelacak atau cookie pihak ketiga. Selengkapnya di{" "}
          <Link href="/privasi" className="text-accent underline underline-offset-4">
            Kebijakan Privasi
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center justify-end gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => decide("declined")}
            className="flex min-h-11 items-center rounded-full border border-ink/10 px-5 text-[13px] font-semibold text-muted hover:text-ink"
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
