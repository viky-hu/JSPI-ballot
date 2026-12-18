import {
  EYEBROW_TEXT,
  HERO_CTAS,
  HERO_HEADLINE_LINES,
  HERO_PILLARS,
  HERO_SUBCOPY,
} from "@/config/site";
import {
  HeadlineFlourishSvg,
  PeekingMascotSvg,
} from "@/components/svg/BallotGlyphs";
import {
  ArrowRightIcon,
  BallotBoxIcon,
  KeyCodeIcon,
  ShieldCheckIcon,
  SparkGridIcon,
} from "@/components/svg/UiIcons";

interface HeroShellProps {
  onSelectAction: (id: string) => void;
  onReplayIntro: () => void;
  introActive: boolean;
  eyebrowText?: string;
  eyebrowStatusTone?: "open" | "closed" | "draft" | "default";
  noticeText: string | null;
  onDismissNotice: () => void;
}

function PillarIcon({ id }: { id: string }) {
  switch (id) {
    case "verify":
      return <ShieldCheckIcon className="h-4 w-4 shrink-0 text-brand" />;
    case "universal":
      return <SparkGridIcon className="h-4 w-4 shrink-0 text-brand" />;
    default:
      return null;
  }
}

export function HeroShell({
  onSelectAction,
  onReplayIntro,
  introActive,
  eyebrowText,
  eyebrowStatusTone = "default",
  noticeText,
  onDismissNotice,
}: HeroShellProps) {
  const dotColor =
    eyebrowStatusTone === "open"
      ? "var(--site-success)"
      : eyebrowStatusTone === "closed"
        ? "var(--site-muted)"
        : "var(--site-brand)";

  return (
    <main className="no-scrollbar relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-x-hidden overflow-y-auto px-5 pt-[clamp(48px,7dvh,64px)] pb-[clamp(20px,3.5dvh,36px)] md:px-10 md:py-[clamp(20px,3.5dvh,40px)]">
      {/* Subtle pure-SVG architectural blueprint dot grid + concentric orbit accent */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.4]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="sujing-blueprint-dots"
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.15" fill="color-mix(in srgb, var(--site-ink) 14%, transparent)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sujing-blueprint-dots)" />
      </svg>

      {/* Desktop-only ambient floating SVG ballot & blueprint corner motifs */}
      <div
        aria-hidden="true"
        data-hero-stagger=""
        className="pointer-events-none absolute top-10 right-10 hidden select-none xl:block"
      >
        <svg
          viewBox="0 0 120 120"
          className="h-24 w-24 text-ink/18"
          fill="none"
        >
          <circle
            cx="60"
            cy="60"
            r="52"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="6 6"
          />
          <circle cx="60" cy="60" r="34" stroke="currentColor" strokeWidth="1" />
          <path
            d="M 60 18 V 30 M 60 90 V 102 M 18 60 H 30 M 90 60 H 102"
            stroke="var(--site-brand)"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div
        aria-hidden="true"
        data-hero-stagger=""
        className="pointer-events-none absolute right-10 bottom-8 hidden select-none xl:block"
      >
        <div className="border-[1.5px] border-ink/25 bg-paper/85 px-4 py-3 shadow-[-3px_3px_0_color-mix(in_srgb,var(--site-ink)_16%,transparent)] backdrop-blur-xs">
          <div className="flex items-center gap-2 text-[12px] text-ink">
            <span className="inline-block h-2 w-2 rounded-full bg-brand" />
            <span>无记名双选票通道</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="h-1.5 w-6 bg-ink/20" />
            <span className="h-1.5 w-10 bg-brand/45" />
          </div>
        </div>
      </div>

      {/* Mobile Peeking Mascot (bottom-left edge, same side as desktop) */}
      <button
        type="button"
        data-peeking-mascot=""
        data-peeking-mobile=""
        onClick={onReplayIntro}
        disabled={introActive}
        title="点击重播入场动画"
        aria-label="点击重播开场动画"
        className="fixed bottom-[max(28px,env(safe-area-inset-bottom))] left-0 z-20 cursor-pointer p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:hidden"
      >
        <PeekingMascotSvg orientation="right" className="h-[76px] w-[48px]" />
      </button>

      {/* Desktop Peeking Mascot (bottom-left edge) */}
      <button
        type="button"
        data-peeking-mascot=""
        data-peeking-desktop=""
        onClick={onReplayIntro}
        disabled={introActive}
        title="点击重播入场动画"
        aria-label="点击重播开场动画"
        className="fixed bottom-10 left-0 z-20 hidden cursor-pointer p-0 transition-transform duration-200 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:block"
      >
        <PeekingMascotSvg orientation="right" className="h-[92px] w-[58px]" />
      </button>

      {/* Hero Content Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-col items-center text-center">
        {/* Status label with live beacon */}
        <div
          data-hero-stagger=""
          className="mb-[clamp(14px,2.4dvh,28px)] inline-flex max-w-full items-center gap-2.5 border border-ink/16 bg-paper px-4 py-1.5 text-[13px] text-ink shadow-[0_6px_18px_-12px_color-mix(in_srgb,var(--site-ink)_35%,transparent)] sm:text-[14px] md:text-[15px]"
        >
          <svg
            viewBox="0 0 18 18"
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            {eyebrowStatusTone === "open" ? (
              <circle
                cx="9"
                cy="9"
                r="7"
                fill={dotColor}
                fillOpacity="0.22"
                className="animate-ping"
                style={{ transformOrigin: "9px 9px" }}
              />
            ) : null}
            <circle cx="9" cy="9" r="4.5" fill={dotColor} />
          </svg>
          <span className="truncate">{eyebrowText || EYEBROW_TEXT}</span>
        </div>

        {/* Display headline in the shared interface font */}
        <h1 className="m-0 flex flex-col items-center text-[clamp(2.25rem,min(8.2vw,7.4dvh),5.4rem)] leading-[1.12] font-normal tracking-[-0.01em] text-ink">
          <span data-hero-stagger="" className="block">
            {HERO_HEADLINE_LINES[0]}
          </span>
          <span data-hero-stagger="" className="block">
            {HERO_HEADLINE_LINES[1]}
          </span>
          <span
            data-hero-stagger=""
            className="relative mt-1 inline-block text-brand"
          >
            {HERO_HEADLINE_LINES[2]}
            <HeadlineFlourishSvg className="pointer-events-none absolute -bottom-2.5 left-1/2 w-[82%] -translate-x-1/2 md:-bottom-3.5" />
          </span>
        </h1>

        {/* Subtitle */}
        <p
          data-hero-stagger=""
          className="mt-[clamp(16px,2.8dvh,32px)] max-w-[580px] text-[15px] leading-[1.65] text-muted md:text-[18px]"
        >
          {HERO_SUBCOPY}
        </p>

        {/* Primary and secondary actions */}
        <div
          data-hero-stagger=""
          className="mt-[clamp(20px,3.2dvh,38px)] flex w-full max-w-[440px] flex-col items-stretch justify-center gap-4 sm:w-auto sm:max-w-none sm:flex-row sm:items-center md:gap-5"
        >
          <button
            type="button"
            onClick={() => onSelectAction(HERO_CTAS.primary.id)}
            className="button-raised--primary flex min-h-13 cursor-pointer items-center justify-center gap-2.5 px-7 py-3.5 text-[16px] leading-none md:px-8 md:text-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <BallotBoxIcon className="h-5 w-5 shrink-0" />
            <span>{HERO_CTAS.primary.label}</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" />
          </button>

          <div className="relative flex justify-center">
            <button
              type="button"
              onClick={() => onSelectAction(HERO_CTAS.secondary.id)}
              className="button-raised flex min-h-13 w-full cursor-pointer items-center justify-center gap-2.5 bg-paper px-7 py-3.5 text-[16px] leading-none text-ink sm:w-auto md:px-8 md:text-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <KeyCodeIcon className="h-5 w-5 shrink-0 text-brand" />
              <span>{HERO_CTAS.secondary.label}</span>
            </button>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 -bottom-2.5 border border-ink bg-rose px-2 py-0.5 text-[11px] leading-tight text-ink shadow-[-1.5px_1.5px_0_var(--site-ink)]"
            >
              {HERO_CTAS.secondary.badge}
            </span>
          </div>
        </div>

        {/* Universal Feature Pillars */}
        <ul
          data-hero-stagger=""
          className="mt-[clamp(20px,3.6dvh,42px)] flex flex-wrap items-center justify-center gap-2.5 p-0 list-none md:gap-4"
        >
          {HERO_PILLARS.map((pillar) => (
            <li
              key={pillar.id}
              className="inline-flex items-center gap-2 border border-ink/12 bg-paper/85 px-3.5 py-2 text-[13px] text-ink md:px-4 md:text-[14px]"
            >
              <PillarIcon id={pillar.id} />
              <span>{pillar.label}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Placeholder Feedback Toast */}
      {noticeText ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2"
        >
          <button
            type="button"
            onClick={onDismissNotice}
            className="flex w-full cursor-pointer items-center justify-between gap-3 border-[1.5px] border-ink bg-ink px-4 py-3 text-left text-[14px] leading-snug text-paper shadow-[-4px_4px_0_var(--site-brand)]"
          >
            <span>{noticeText}</span>
            <span className="shrink-0 bg-brand px-2.5 py-1 text-[12px] leading-none text-paper">
              知道了
            </span>
          </button>
        </div>
      ) : null}
    </main>
  );
}
