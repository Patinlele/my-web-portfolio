"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { dictionary, type Lang } from "@/data/i18n";
import { DEFAULT_CMS_CONTENT, type CmsContent } from "@/lib/cmsTypes";
import {
  playClick,
  playClose,
  playExpand,
  playHover,
  playToggle,
  setSfxEnabled,
} from "@/lib/sfx";
import { startChristmasBgm, stopChristmasBgm } from "@/lib/christmasBgm";

type SiteContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof dictionary)[Lang];
  cms: CmsContent;
  soundOn: boolean;
  toggleSound: () => void;
  frosted: boolean;
  toggleFrost: () => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  contactOpen: boolean;
  setContactOpen: (open: boolean) => void;
  scrollLocked: boolean;
  setScrollLocked: (locked: boolean) => void;
  scrollTo: (target: string | number) => void;
};

const SiteContext = createContext<SiteContextValue | null>(null);
const LANG_KEY = "faathin-lang";

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("faathin-lang-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("faathin-lang-change", callback);
  };
}

function getLangSnapshot(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === "id" ? "id" : "en";
  } catch {
    return "en";
  }
}

function getServerLangSnapshot(): Lang {
  return "en";
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot);
  const [cms, setCms] = useState<CmsContent>(DEFAULT_CMS_CONTENT);
  const [soundOn, setSoundOn] = useState(true);
  const [frosted, setFrosted] = useState(false);
  const [menuOpen, setMenuOpenState] = useState(false);
  const [contactOpen, setContactOpenState] = useState(false);
  const [scrollLocked, setScrollLocked] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Fetch live Neon Postgres CMS content (falls back cleanly if DATABASE_URL isn't set yet)
  useEffect(() => {
    let cancelled = false;
    fetch("/api/cms/content", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CmsContent | null) => {
        if (!cancelled && data && Array.isArray(data.works)) {
          setCms(data);
        }
      })
      .catch(() => {
        // stay on DEFAULT_CMS_CONTENT
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    setSfxEnabled(soundOn);
  }, [soundOn]);

  // Play 8-bit Christmas BGM whenever snow mode is active & sound is unmuted
  useEffect(() => {
    if (frosted && soundOn) {
      startChristmasBgm();
    } else {
      stopChristmasBgm();
    }
    return () => {
      stopChristmasBgm();
    };
  }, [frosted, soundOn]);

  function setLang(next: Lang) {
    if (next !== lang) playToggle(next === "id");
    try {
      window.localStorage.setItem(LANG_KEY, next);
      window.dispatchEvent(new Event("faathin-lang-change"));
    } catch {
      // ignore storage errors
    }
  }

  function toggleSound() {
    setSoundOn((prev) => {
      const next = !prev;
      setSfxEnabled(next);
      if (next) playToggle(true);
      return next;
    });
  }

  function toggleFrost() {
    setFrosted((prev) => {
      const next = !prev;
      playToggle(next);
      return next;
    });
  }

  function setMenuOpen(open: boolean) {
    setMenuOpenState((prev) => {
      if (prev !== open) {
        if (open) playExpand();
        else playClose();
      }
      return open;
    });
  }

  function setContactOpen(open: boolean) {
    setContactOpenState((prev) => {
      if (prev !== open) {
        if (open) playExpand();
        else playClose();
      }
      return open;
    });
  }

  // Global magnetic movement (--mx/--my), cursor-tracked glow (--gx/--gy) & micro-SFX for all buttons
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastHovered: Element | null = null;
    let activeMagEl: HTMLElement | null = null;

    function resetMagnetic() {
      if (!activeMagEl) return;
      activeMagEl.style.setProperty("--mx", "0px");
      activeMagEl.style.setProperty("--my", "0px");
      activeMagEl = null;
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target = event.target as HTMLElement | null;
      const glowTarget = target?.closest<HTMLElement>(".pill-solid, .shelf-btn, .btn-glow");

      if (activeMagEl && activeMagEl !== glowTarget) {
        resetMagnetic();
      }

      if (glowTarget) {
        const rect = glowTarget.getBoundingClientRect();
        glowTarget.style.setProperty("--gx", `${(event.clientX - rect.left).toFixed(0)}px`);
        glowTarget.style.setProperty("--gy", `${(event.clientY - rect.top).toFixed(0)}px`);

        if (!reducedMotion && !glowTarget.hasAttribute("disabled")) {
          const dx = Math.max(-10, Math.min(10, (event.clientX - (rect.left + rect.width / 2)) * 0.18));
          const dy = Math.max(-8, Math.min(8, (event.clientY - (rect.top + rect.height / 2)) * 0.24));
          glowTarget.style.setProperty("--mx", `${dx.toFixed(1)}px`);
          glowTarget.style.setProperty("--my", `${dy.toFixed(1)}px`);
          activeMagEl = glowTarget;
        }
      }

      const hoverable = target?.closest("button, a, [role='switch'], [tabindex='0']");
      if (hoverable && hoverable !== lastHovered) {
        lastHovered = hoverable;
        playHover();
      } else if (!hoverable) {
        lastHovered = null;
      }
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;
      const clickable = target?.closest("button, a");
      if (clickable && !clickable.hasAttribute("data-no-sfx")) {
        playClick();
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerleave", resetMagnetic);
    window.addEventListener("blur", resetMagnetic);
    return () => {
      resetMagnetic();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerleave", resetMagnetic);
      window.removeEventListener("blur", resetMagnetic);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 0.78,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      wheelMultiplier: 1.12,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    function onAnchorClick(event: MouseEvent) {
      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.querySelector<HTMLElement>(hash);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -20 });
    }
    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (menuOpen || contactOpen || scrollLocked) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [menuOpen, contactOpen, scrollLocked]);

  useEffect(() => {
    let frame = 0;
    let lastDark: boolean | null = null;

    function updateTheme() {
      frame = 0;
      const carousel = document.getElementById("karya");
      const aboutDark = document.getElementById("about-dark-zone");
      let isDark = false;

      if (carousel) {
        isDark = carousel.getBoundingClientRect().top <= window.innerHeight * 0.14;
      } else if (aboutDark) {
        isDark = aboutDark.getBoundingClientRect().top <= window.innerHeight * 0.72;
      }

      if (isDark !== lastDark) {
        lastDark = isDark;
        document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
      }
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(updateTheme);
    }

    updateTheme();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  function scrollTo(target: string | number) {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -20 });
    } else if (typeof target === "string") {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: target, behavior: "smooth" });
    }
  }

  return (
    <SiteContext.Provider
      value={{
        lang,
        setLang,
        t: dictionary[lang],
        cms,
        soundOn,
        toggleSound,
        frosted,
        toggleFrost,
        menuOpen,
        setMenuOpen,
        contactOpen,
        setContactOpen,
        scrollLocked,
        setScrollLocked,
        scrollTo,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}
