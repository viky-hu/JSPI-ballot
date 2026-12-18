import { PALETTE } from "@/config/site";
import {
  BALLOT_LETTERS,
  BallotGlyph,
  MascotLetterASvg,
} from "@/components/svg/BallotGlyphs";

/**
 * Full-screen intro curtain with separate desktop and mobile compositions.
 * - Desktop/Tablet (>= 768px): Bottom full-width row of custom SVG "BALLOT" glyphs.
 * - Mobile (< 768px): Compact full "BALLOT" wordmark near top + giant solo "A" mascot peeking from bottom.
 * Uses GPU-composited clip-path inset() for a razor-sharp horizontal upward wipe.
 */
export function BallotIntroOverlay() {
  return (
    <div
      data-intro-overlay=""
      aria-hidden="true"
      className="fixed inset-0 z-40 overflow-hidden select-none pointer-events-none"
      style={{ backgroundColor: PALETTE.primary }}
    >
      {/* Desktop / Tablet Stage */}
      <div
        data-intro-desktop=""
        className="hidden md:flex h-full w-full items-end justify-center px-[clamp(16px,2.2vw,36px)] pb-0"
      >
        <div
          data-intro-desktop-wordmark=""
          className="flex w-full max-w-[1680px] items-end justify-between gap-[clamp(10px,1.6vw,26px)]"
        >
          {BALLOT_LETTERS.map((item) => (
            <div
              key={item.key}
              data-intro-letter=""
              data-letter-role={item.isMascot ? "mascot" : "peer"}
              data-tilt={item.tiltDeg}
              style={{ flex: `${item.widthWeight} 1 0%` }}
              className="flex items-end justify-center overflow-visible"
            >
              <BallotGlyph
                char={item.char}
                fillColor={PALETTE.paper}
                cutoutColor={PALETTE.primary}
                className="block h-auto w-full max-h-[42vh] overflow-visible"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Stage */}
      <div
        data-intro-mobile=""
        className="flex md:hidden h-full w-full flex-col items-center justify-between px-4 pt-[max(28px,env(safe-area-inset-top))] pb-0"
      >
        <div
          data-intro-mobile-top=""
          className="flex w-full max-w-[380px] items-end justify-between gap-2 pt-2"
        >
          {BALLOT_LETTERS.map((item) => (
            <div
              key={`mobile-${item.key}`}
              data-mobile-top-letter=""
              style={{ flex: `${item.widthWeight} 1 0%` }}
              className="flex items-end justify-center overflow-visible"
            >
              <BallotGlyph
                char={item.char}
                fillColor={PALETTE.paper}
                cutoutColor={PALETTE.primary}
                className="block h-auto w-full overflow-visible"
              />
            </div>
          ))}
        </div>

        <div
          data-intro-mobile-mascot=""
          className="flex w-full items-end justify-center overflow-visible"
        >
          <MascotLetterASvg
            fillColor={PALETTE.paper}
            cutoutColor={PALETTE.primary}
            className="block h-auto w-[min(68vw,272px)] max-h-[46dvh] overflow-visible"
          />
        </div>
      </div>
    </div>
  );
}
