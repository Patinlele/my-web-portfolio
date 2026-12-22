import type { ReactNode } from "react";

export type SkillIconItem = {
  id: string;
  name: string;
  group: "programming" | "apps";
  glow: string;
  render: () => ReactNode;
};

export const skillIconItems: SkillIconItem[] = [
  // === PROGRAMMING & TECH ===
  {
    id: "c",
    name: "C",
    group: "programming",
    glow: "rgba(92, 107, 192, 0.35)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#283593" d="M24 4 7 14v20l17 10 17-10V14L24 4Z" />
        <path fill="#3949AB" d="M24 4 7 14v20l17 10V4Z" />
        <path fill="#5C6BC0" d="M24 4 41 14v20L24 24V4Z" />
        <path fill="#FFFFFF" d="M24 14a10 10 0 1 0 8.66 15l-4.33-2.5A5 5 0 1 1 24 19a5 5 0 0 1 4.33 2.5l4.33-2.5A10 10 0 0 0 24 14Z" />
      </svg>
    ),
  },
  {
    id: "kotlin",
    name: "Kotlin",
    group: "programming",
    glow: "rgba(127, 82, 255, 0.38)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <defs>
          <linearGradient id="kotlin-g" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0095D5" />
            <stop offset="50%" stopColor="#7F52FF" />
            <stop offset="100%" stopColor="#F88909" />
          </linearGradient>
        </defs>
        <path fill="url(#kotlin-g)" d="M8 8h32L24 24l16 16H8V8Z" />
      </svg>
    ),
  },
  {
    id: "java",
    name: "Java",
    group: "programming",
    glow: "rgba(234, 45, 46, 0.32)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#EA2D2E" d="M25.5 7c3 4-4.5 6.8-2.2 10.6 1.2 2 3.7 3 2.3 5.4 3.5-2.6 1.5-5.6-.3-7.6-1.9-2.2 2.4-4.6.2-8.4Zm-5 4.5c2 3.2-3.4 5-1.4 8.2 1 1.6 2.8 2.4 1.6 4.3 2.7-2 1.2-4.3-.2-5.9-1.4-1.7 1.7-3.6 0-6.6Z" />
        <path fill="#5382A1" d="M12 26h20v4a10 10 0 0 1-20 0v-4Z" />
        <path fill="none" stroke="#5382A1" strokeWidth="2.8" strokeLinecap="round" d="M32 27.5h2.5a3.5 3.5 0 0 1 0 7H31" />
        <path fill="none" stroke="#5382A1" strokeWidth="2.6" strokeLinecap="round" d="M11 41c6 2.2 16 2.2 24 0" />
      </svg>
    ),
  },
  {
    id: "javascript",
    name: "JavaScript",
    group: "programming",
    glow: "rgba(247, 223, 30, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="9" fill="#F7DF1E" />
        <path fill="#1D1D1F" d="M24.2 31.6c0 3.7-2.2 5.4-5.4 5.4-2.9 0-4.6-1.5-5.4-3.3l2.9-1.8c.6 1 1.1 1.8 2.3 1.8 1.2 0 1.9-.5 1.9-2.3V19h3.7v12.6Zm8.5 5.4c-3.5 0-5.8-1.7-6.9-3.9l3-1.7c.8 1.3 1.8 2.3 3.7 2.3 1.5 0 2.5-.8 2.5-1.8 0-1.3-1-1.7-2.7-2.5l-.9-.4c-2.7-1.1-4.5-2.6-4.5-5.6 0-2.8 2.1-4.9 5.5-4.9 2.4 0 4.1.8 5.3 3l-2.9 1.9c-.6-1.1-1.3-1.6-2.4-1.6-1.1 0-1.8.7-1.8 1.6 0 1.1.7 1.6 2.3 2.3l.9.4c3.2 1.4 5 2.7 5 5.9 0 3.4-2.7 5.1-6.1 5.1Z" />
      </svg>
    ),
  },
  {
    id: "typescript",
    name: "TypeScript",
    group: "programming",
    glow: "rgba(49, 120, 198, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="9" fill="#3178C6" />
        <path fill="#FFFFFF" d="M13 22.5h12.2v3.1h-4.3V37h-3.6V25.6H13v-3.1Zm19.7 14.8c-2.8 0-4.8-1.1-5.9-2.9l2.7-1.7c.7 1.1 1.6 1.8 3.2 1.8 1.3 0 2.1-.6 2.1-1.5 0-1-.8-1.4-2.3-2l-.9-.4c-2.4-1-4-2.2-4-4.9 0-2.5 1.9-4.4 5-4.4 2.2 0 3.7.8 4.8 2.6l-2.6 1.7c-.6-1-1.2-1.4-2.2-1.4-1 0-1.6.6-1.6 1.4 0 1 .6 1.4 2.1 2l.9.4c2.9 1.2 4.5 2.5 4.5 5.2 0 3-2.4 4.1-5.8 4.1Z" />
      </svg>
    ),
  },
  {
    id: "react",
    name: "React",
    group: "programming",
    glow: "rgba(97, 218, 251, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <circle cx="24" cy="24" r="3.6" fill="#00D8FF" />
        <g fill="none" stroke="#00D8FF" strokeWidth="2.4">
          <ellipse cx="24" cy="24" rx="18" ry="7" />
          <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)" />
          <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)" />
        </g>
      </svg>
    ),
  },
  {
    id: "nextjs",
    name: "Next.js",
    group: "programming",
    glow: "rgba(128, 128, 128, 0.35)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <circle cx="24" cy="24" r="19" className="fill-fg" />
        <path
          className="fill-bg"
          d="M17.2 32V16h3.2l11.5 16.5a15.5 15.5 0 0 1-2.6 1.6L20 20.8V32h-2.8Zm11-16h2.8v11.2l-2.8-4.1V16Z"
        />
      </svg>
    ),
  },
  {
    id: "nodejs",
    name: "Node.js",
    group: "programming",
    glow: "rgba(83, 158, 67, 0.38)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#539E43" d="M24 5 7.5 14.5v19L24 43l16.5-9.5v-19L24 5Z" />
        <path fill="#FFFFFF" d="M24 14.5 15.5 19.4v9.2L24 33.5l8.5-4.9v-9.2L24 14.5Zm0 3.3 5.6 3.2v6L24 30.2 18.4 27v-6l5.6-3.2Z" />
      </svg>
    ),
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    group: "programming",
    glow: "rgba(56, 189, 248, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path
          fill="#38BDF8"
          d="M24 13c-5.3 0-8.7 2.7-10 8 2-2.7 4.3-3.7 7-3 1.5.4 2.6 1.5 3.8 2.7 2 2 4.3 4.3 9.2 4.3 5.3 0 8.7-2.7 10-8-2 2.7-4.3 3.7-7 3-1.5-.4-2.6-1.5-3.8-2.7C31.2 15.3 28.9 13 24 13Zm-10 12c-5.3 0-8.7 2.7-10 8 2-2.7 4.3-3.7 7-3 1.5.4 2.6 1.5 3.8 2.7 2 2 4.3 4.3 9.2 4.3 5.3 0 8.7-2.7 10-8-2 2.7-4.3 3.7-7 3-1.5-.4-2.6-1.5-3.8-2.7C21.2 27.3 18.9 25 14 25Z"
        />
      </svg>
    ),
  },
  {
    id: "html",
    name: "HTML5",
    group: "programming",
    glow: "rgba(227, 79, 38, 0.38)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#E34F26" d="M9 7l3 31 12 3.5L36 38l3-31H9Z" />
        <path fill="#EF652A" d="M24 9.8v28.9l9.7-2.8L36 9.8H24Z" />
        <path fill="#FFFFFF" d="M15 14h18l-.5 4H19l.4 4h12.8l-1 11.2L24 35.3l-7.2-2.1-.5-5.7h3.9l.2 2.7 3.6 1 3.6-1 .4-4.2H15.8L15 14Z" />
      </svg>
    ),
  },
  {
    id: "css",
    name: "CSS3",
    group: "programming",
    glow: "rgba(21, 114, 182, 0.38)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#1572B6" d="M9 7l3 31 12 3.5L36 38l3-31H9Z" />
        <path fill="#33A9DC" d="M24 9.8v28.9l9.7-2.8L36 9.8H24Z" />
        <path fill="#FFFFFF" d="M15 14h18l-.4 4H24l8.2 3.4-.9 11.8L24 35.3l-7.2-2.1-.5-5.5h3.9l.2 2.5 3.6 1 3.6-1 .4-4.7H16.2l-.3-3.7 8.1-3.3H15.4L15 14Z" />
      </svg>
    ),
  },
  {
    id: "python",
    name: "Python",
    group: "programming",
    glow: "rgba(55, 118, 171, 0.4)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <path fill="#3776AB" d="M23.7 7c-7.8 0-7.3 3.4-7.3 3.4v3.6h7.5v1.1H13.4S8 14.5 8 22.4s4.7 7.6 4.7 7.6h2.8v-3.7s-.2-4.7 4.6-4.7h7.8s4.4.1 4.4-4.3v-6.8S33 7 23.7 7Zm-4.2 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z" />
        <path fill="#FFD43B" d="M24.3 41c7.8 0 7.3-3.4 7.3-3.4V34h-7.5v-1.1h10.5s5.4.6 5.4-7.3-4.7-7.6-4.7-7.6h-2.8v3.7s.2 4.7-4.6 4.7h-7.8s-4.4-.1-4.4 4.3v6.8S15 41 24.3 41Zm4.2-2.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
      </svg>
    ),
  },
  {
    id: "git",
    name: "Git",
    group: "programming",
    glow: "rgba(240, 80, 50, 0.4)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="10" y="10" width="28" height="28" rx="6" transform="rotate(45 24 24)" fill="#F05032" />
        <path fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" d="M24 14v20m0-12 7 7" />
        <circle cx="24" cy="18" r="2.8" fill="#FFFFFF" />
        <circle cx="24" cy="32" r="2.8" fill="#FFFFFF" />
        <circle cx="31" cy="25" r="2.8" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: "github",
    name: "GitHub",
    group: "programming",
    glow: "rgba(128, 128, 128, 0.35)",
    render: () => (
      <svg viewBox="0 0 24 24" className="size-8 fill-fg" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12v3.14c0 .3.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    ),
  },
  {
    id: "sql",
    name: "SQL",
    group: "programming",
    glow: "rgba(0, 117, 143, 0.38)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <ellipse cx="24" cy="13" rx="14" ry="5.5" fill="#0EA5E9" />
        <path fill="#0284C7" d="M10 13v8c0 3 6.3 5.5 14 5.5s14-2.5 14-5.5v-8c0 3-6.3 5.5-14 5.5S10 16 10 13Z" />
        <path fill="#0369A1" d="M10 21v8c0 3 6.3 5.5 14 5.5s14-2.5 14-5.5v-8c0 3-6.3 5.5-14 5.5S10 24 10 21Z" />
        <path fill="#075985" d="M10 29v6c0 3 6.3 5.5 14 5.5s14-2.5 14-5.5v-6c0 3-6.3 5.5-14 5.5S10 32 10 29Z" />
      </svg>
    ),
  },
  {
    id: "rest-api",
    name: "REST API",
    group: "programming",
    glow: "rgba(16, 185, 129, 0.36)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="10" fill="#10B981" />
        <path fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" d="M18 16c-2.5 0-3 1.5-3 3.5v2c0 1.4-1 2.5-2.5 2.5 1.5 0 2.5 1.1 2.5 2.5v2c0 2 .5 3.5 3 3.5m12-16c2.5 0 3 1.5 3 3.5v2c0 1.4 1 2.5 2.5 2.5-1.5 0-2.5 1.1-2.5 2.5v2c0 2-.5 3.5-3 3.5" />
        <circle cx="24" cy="24" r="2.4" fill="#FFFFFF" />
      </svg>
    ),
  },

  // === APLIKASI KREATIF (macOS-style App Icons) ===
  {
    id: "figma",
    name: "Figma",
    group: "apps",
    glow: "rgba(162, 89, 255, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="6" y="6" width="36" height="36" rx="10" fill="#1E1E1E" />
        <path fill="#F24E1E" d="M19.5 12H24v8h-4.5a4 4 0 1 1 0-8Z" />
        <path fill="#FF7262" d="M24 12h4.5a4 4 0 1 1 0 8H24v-8Z" />
        <path fill="#A259FF" d="M19.5 20H24v8h-4.5a4 4 0 1 1 0-8Z" />
        <circle cx="28" cy="24" r="4" fill="#1ABCFE" />
        <path fill="#0ACF83" d="M19.5 28H24v4a4 4 0 1 1-4.5-4Z" />
      </svg>
    ),
  },
  {
    id: "premiere",
    name: "Adobe Premiere Pro",
    group: "apps",
    glow: "rgba(153, 153, 255, 0.45)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="5" y="5" width="38" height="38" rx="10" fill="#00005B" stroke="#9999FF" strokeOpacity="0.35" strokeWidth="1.5" />
        <text x="24" y="30.5" textAnchor="middle" fill="#9999FF" fontSize="18.5" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="-0.5">
          Pr
        </text>
      </svg>
    ),
  },
  {
    id: "davinci",
    name: "DaVinci Resolve",
    group: "apps",
    glow: "rgba(56, 189, 248, 0.42)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="5" y="5" width="38" height="38" rx="10" fill="#16181D" />
        <circle cx="24" cy="17.2" r="6.2" fill="#38BDF8" fillOpacity="0.92" />
        <circle cx="17.8" cy="28" r="6.2" fill="#4ADE80" fillOpacity="0.92" />
        <circle cx="30.2" cy="28" r="6.2" fill="#FB7185" fillOpacity="0.92" />
        <circle cx="24" cy="24.2" r="2.8" fill="#16181D" />
      </svg>
    ),
  },
  {
    id: "lightroom",
    name: "Adobe Lightroom",
    group: "apps",
    glow: "rgba(49, 168, 255, 0.45)",
    render: () => (
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        <rect x="5" y="5" width="38" height="38" rx="10" fill="#001E36" stroke="#31A8FF" strokeOpacity="0.35" strokeWidth="1.5" />
        <text x="24" y="30.5" textAnchor="middle" fill="#31A8FF" fontSize="18.5" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="-0.5">
          Lr
        </text>
      </svg>
    ),
  },
];
