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
      return <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#3152F4]" />;
    case "universal":
      return <SparkGridIcon className="h-4 w-4 shrink-0 text-[#3152F4]" />;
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
      ? "#16A34A"
      : eyebrowStatusTone === "closed"
        ? "#526380"
        : "#3152F4";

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
            <circle cx="2" cy="2" r="1.15" fill="rgba(16, 36, 72, 0.14)" />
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
          className="h-24 w-24 text-[#102448]/18"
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
            stroke="#3152F4"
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
        <div className="rotate-[4deg] rounded-2xl border-[1.5px] border-[#102448]/25 bg-[#FFFFFF]/85 px-4 py-3 shadow-[-3px_3px_0_rgba(16,36,72,0.16)] backdrop-blur-xs">
          <div className="flex items-center gap-2 text-[12px] text-[#102448]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#3152F4]" />
            <span>无记名双选票通道</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="h-1.5 w-6 rounded-full bg-[#102448]/20" />
            <span className="h-1.5 w-10 rounded-full bg-[#3152F4]/45" />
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
        className="fixed bottom-[max(28px,env(safe-area-inset-bottom))] left-0 z-20 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3152F4] md:hidden"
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
        className="fixed bottom-10 left-0 z-20 hidden cursor-pointer border-0 bg-transparent p-0 transition-transform duration-200 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3152F4] md:block"
      >
        <PeekingMascotSvg orientation="right" className="h-[92px] w-[58px]" />
      </button>

      {/* Hero Content Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-col items-center text-center">
        {/* Eyebrow Pill with pure-SVG live beacon */}
        <div
          data-hero-stagger=""
          className="mb-[clamp(14px,2.4dvh,28px)] inline-flex max-w-full items-center gap-2.5 rounded-full border border-[rgba(16,36,72,0.16)] bg-[#FFFFFF] px-4 py-1.5 text-[13px] text-[#102448] shadow-[0_6px_18px_-12px_rgba(16,36,72,0.35)] sm:text-[14px] md:text-[15px]"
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

        {/* Display Headline in DingTalk JinBuTi */}
        <h1 className="m-0 flex flex-col items-center text-[clamp(2.25rem,min(8.2vw,7.4dvh),5.4rem)] leading-[1.08] font-normal tracking-[-0.02em] text-[#102448]">
          <span data-hero-stagger="" className="block">
            {HERO_HEADLINE_LINES[0]}
          </span>
          <span data-hero-stagger="" className="block">
            {HERO_HEADLINE_LINES[1]}
          </span>
          <span
            data-hero-stagger=""
            className="relative mt-1 inline-block text-[#3152F4]"
          >
            {HERO_HEADLINE_LINES[2]}
            <HeadlineFlourishSvg className="pointer-events-none absolute -bottom-2.5 left-1/2 w-[82%] -translate-x-1/2 md:-bottom-3.5" />
          </span>
        </h1>

        {/* Subtitle */}
        <p
          data-hero-stagger=""
          className="mt-[clamp(16px,2.8dvh,32px)] max-w-[580px] text-[15px] leading-[1.65] text-[#526380] md:text-[18px]"
        >
          {HERO_SUBCOPY}
        </p>

        {/* Primary & Secondary Tactile Pill CTAs */}
        <div
          data-hero-stagger=""
          className="mt-[clamp(20px,3.2dvh,38px)] flex w-full max-w-[440px] flex-col items-stretch justify-center gap-4 sm:w-auto sm:max-w-none sm:flex-row sm:items-center md:gap-5"
        >
          <button
            type="button"
            onClick={() => onSelectAction(HERO_CTAS.primary.id)}
            className="pill-tactile--blue-shadow flex min-h-13 cursor-pointer items-center justify-center gap-2.5 bg-[#102448] px-7 py-3.5 text-[16px] leading-none text-[#FFFFFF] md:px-8 md:text-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3152F4]"
          >
            <BallotBoxIcon className="h-5 w-5 shrink-0" />
            <span>{HERO_CTAS.primary.label}</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" />
          </button>

          <div className="relative flex justify-center">
            <button
              type="button"
              onClick={() => onSelectAction(HERO_CTAS.secondary.id)}
              className="pill-tactile flex min-h-13 w-full cursor-pointer items-center justify-center gap-2.5 bg-[#FFFFFF] px-7 py-3.5 text-[16px] leading-none text-[#102448] sm:w-auto md:px-8 md:text-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3152F4]"
            >
              <KeyCodeIcon className="h-5 w-5 shrink-0 text-[#3152F4]" />
              <span>{HERO_CTAS.secondary.label}</span>
            </button>
            {/* Playful Maggie-inspired tilted Chinese badge */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1.5 -bottom-2.5 rotate-[-5deg] rounded-[5px] border border-[#102448] bg-[#DCE6FF] px-2 py-0.5 text-[11px] leading-tight text-[#102448] shadow-[-1.5px_1.5px_0_#102448]"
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
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(16,36,72,0.12)] bg-[#FFFFFF]/85 px-3.5 py-2 text-[13px] text-[#102448] md:px-4 md:text-[14px]"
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
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#102448] bg-[#102448] px-4 py-3 text-left text-[14px] leading-snug text-[#FFFFFF] shadow-[-4px_4px_0_#3152F4]"
          >
            <span>{noticeText}</span>
            <span className="shrink-0 rounded-full bg-[#3152F4] px-2.5 py-1 text-[12px] leading-none text-[#FFFFFF]">
              知道了
            </span>
          </button>
        </div>
      ) : null}
    </main>
  );
}
