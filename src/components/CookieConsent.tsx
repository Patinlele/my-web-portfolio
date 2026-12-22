"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useSite } from "./SiteProvider";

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
    return false;
  }
}

function getServerSnapshot() {
  return false;
}

export default function CookieConsent() {
  const { t } = useSite();
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function decide(choice: "accepted" | "declined") {
    try {
      localStorage.setItem(STORAGE_KEY, `${choice}:${Date.now()}`);
      window.dispatchEvent(new Event("consent-change"));
    } catch {
      // ignore
    }
  }

  if (!visible) return null;

  return (
    <div role="dialog" aria-label="Cookie consent" className="fixed inset-x-0 bottom-0 z-50 px-4 pb-4">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-[16px] border border-line bg-bg/95 p-4 text-fg shadow-xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
        <p className="text-[12px] leading-5 text-muted sm:text-[13px] sm:leading-relaxed">
          {t.cookie.text}{" "}
          <Link href="/privasi" className="text-fg underline underline-offset-4">
            {t.cookie.more}
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => decide("declined")}
            className="flex h-10 cursor-pointer items-center rounded-full border border-line px-4 text-xs font-medium text-muted transition-colors hover:text-fg"
          >
            {t.cookie.decline}
          </button>
          <button
            type="button"
            onClick={() => decide("accepted")}
            className="h-10 cursor-pointer rounded-full bg-solid-bg px-5 text-xs font-medium text-solid-fg transition-opacity hover:opacity-85"
          >
            {t.cookie.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
