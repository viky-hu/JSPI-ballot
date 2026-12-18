import type { SVGProps } from "react";

export interface LetterSvgProps {
  fillColor?: string;
  cutoutColor?: string;
  className?: string;
}

/**
 * Chunky geometric double-bowl "B" (viewBox 0 0 88 110), flush at y=110.
 * Uses evenodd fillRule with two compact pill cutouts matching the Maggie wordmark silhouette.
 */
export function LetterBSvg({
  fillColor = "var(--site-paper)",
  className,
}: LetterSvgProps) {
  return (
    <svg
      viewBox="0 0 88 110"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={fillColor}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 0 18 C 0 7 7 0 18 0 L 49 0 C 69 0 82 11 82 28 C 82 39 76 47 67 51 C 79 56 88 66 88 80 C 88 99 74 110 52 110 L 0 110 Z
           M 31 20 L 44 20 C 50 20 53 23 53 28 C 53 33 50 36 44 36 L 31 36 Z
           M 31 64 L 46 64 C 53 64 57 68 57 75 C 57 82 53 86 46 86 L 31 86 Z"
      />
    </svg>
  );
}

/**
 * Mascot letter "A" (viewBox 0 0 80 110), flush at y=110.
 * Tall rounded-arch capsule with separate eye group ([data-mascot-eyes]) and smiling mouth
 * ([data-mascot-mouth]) so GSAP can animate eye alignment, blinking, and fine-pointer tracking.
 */
export function MascotLetterASvg({
  fillColor = "var(--site-paper)",
  cutoutColor = "var(--site-primary)",
  className,
}: LetterSvgProps) {
  return (
    <svg
      viewBox="0 0 80 110"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={fillColor}
        d="M 0 40 A 40 40 0 0 1 80 40 L 80 110 L 46 110 L 46 71 A 6 6 0 0 0 34 71 L 34 110 L 0 110 Z"
      />
      <g data-mascot-eyes="">
        <circle
          data-mascot-eye=""
          cx="27"
          cy="34"
          r="5.3"
          fill={cutoutColor}
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        />
        <circle
          data-mascot-eye=""
          cx="53"
          cy="34"
          r="5.3"
          fill={cutoutColor}
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        />
      </g>
      <path
        data-mascot-mouth=""
        fill={cutoutColor}
        d="M 33.5 45.5 L 46.5 45.5 A 6.5 6.5 0 0 1 33.5 45.5 Z"
        style={{ transformBox: "fill-box", transformOrigin: "50% 35%" }}
      />
    </svg>
  );
}

/**
 * Chunky rounded-top "L" (viewBox 0 0 74 110), flush at y=110.
 */
export function LetterLSvg({
  fillColor = "var(--site-paper)",
  className,
}: LetterSvgProps) {
  return (
    <svg
      viewBox="0 0 74 110"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={fillColor}
        d="M 0 19 A 19 19 0 0 1 38 19 L 38 66 C 38 71 42 75 47 75 L 55 75 A 17.5 17.5 0 0 1 72.5 92.5 L 72.5 110 L 0 110 Z"
      />
    </svg>
  );
}

/**
 * Chunky rounded stadium "O" (viewBox 0 0 84 110), flush at y=110.
 * Features a narrow vertical slit counter echoing the A-mascot slit.
 */
export function LetterOSvg({
  fillColor = "var(--site-paper)",
  className,
}: LetterSvgProps) {
  return (
    <svg
      viewBox="0 0 84 110"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={fillColor}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 0 42 A 42 42 0 0 1 84 42 L 84 82 C 84 100 71 110 52 110 L 32 110 C 13 110 0 100 0 82 Z
           M 34 40 L 34 72 A 8 8 0 0 0 50 72 L 50 40 A 8 8 0 0 0 34 40 Z"
      />
    </svg>
  );
}

/**
 * Chunky rounded crossbar "T" (viewBox 0 0 84 110), flush at y=110.
 */
export function LetterTSvg({
  fillColor = "var(--site-paper)",
  className,
}: LetterSvgProps) {
  return (
    <svg
      viewBox="0 0 84 110"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={fillColor}
        d="M 19 0 L 65 0 A 19 19 0 0 1 84 19 A 19 19 0 0 1 65 38 L 61 38 L 61 110 L 23 110 L 23 38 L 19 38 A 19 19 0 0 1 0 19 A 19 19 0 0 1 19 0 Z"
      />
    </svg>
  );
}

export interface BallotLetterSpec {
  key: string;
  char: "B" | "A" | "L" | "O" | "T";
  widthWeight: number;
  isMascot: boolean;
  tiltDeg: number;
}

export const BALLOT_LETTERS: readonly BallotLetterSpec[] = [
  { key: "b-0", char: "B", widthWeight: 88, isMascot: false, tiltDeg: -2.2 },
  { key: "a-1", char: "A", widthWeight: 80, isMascot: true, tiltDeg: 0 },
  { key: "l-2", char: "L", widthWeight: 74, isMascot: false, tiltDeg: 2.0 },
  { key: "l-3", char: "L", widthWeight: 74, isMascot: false, tiltDeg: -1.6 },
  { key: "o-4", char: "O", widthWeight: 84, isMascot: false, tiltDeg: 1.8 },
  { key: "t-5", char: "T", widthWeight: 84, isMascot: false, tiltDeg: -1.8 },
] as const;

export function BallotGlyph({
  char,
  fillColor,
  cutoutColor,
  className,
}: {
  char: BallotLetterSpec["char"];
  fillColor?: string;
  cutoutColor?: string;
  className?: string;
}) {
  switch (char) {
    case "B":
      return <LetterBSvg fillColor={fillColor} className={className} />;
    case "A":
      return (
        <MascotLetterASvg
          fillColor={fillColor}
          cutoutColor={cutoutColor}
          className={className}
        />
      );
    case "L":
      return <LetterLSvg fillColor={fillColor} className={className} />;
    case "O":
      return <LetterOSvg fillColor={fillColor} className={className} />;
    case "T":
      return <LetterTSvg fillColor={fillColor} className={className} />;
  }
}

/**
 * Compact mascot badge for the home and replay controls.
 */
export function MascotBadgeSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="var(--site-primary)"
        d="M 4 38 A 36 36 0 0 1 76 38 L 76 96 L 45 96 L 45 66 A 5 5 0 0 0 35 66 L 35 96 L 4 96 Z"
      />
      <g data-track-eyes="">
        <circle cx="28" cy="34" r="4.8" fill="var(--site-surface)" />
        <circle cx="52" cy="34" r="4.8" fill="var(--site-surface)" />
      </g>
      <path
        fill="var(--site-surface)"
        d="M 34 45 L 46 45 A 6 6 0 0 1 34 45 Z"
      />
    </svg>
  );
}

/**
 * Square plaque with the full mascot visible inside the frame.
 */
export function MascotPlaqueSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 72 72"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Offset shadow */}
      <rect x="0" y="8" width="62" height="62" fill="var(--site-brand)" />
      <rect
        x="6"
        y="2"
        width="62"
        height="62"
        fill="var(--site-paper)"
        stroke="var(--site-ceremony-gold)"
        strokeWidth="2.4"
      />
      {/* Mascot A fully contained with clear bottom margin */}
      <g transform="translate(21.8 12.3) scale(0.38)">
        <path
          fill="var(--site-primary)"
          d="M 4 38 A 36 36 0 0 1 76 38 L 76 96 L 45 96 L 45 66 A 5 5 0 0 0 35 66 L 35 96 L 4 96 Z"
        />
        <g data-track-eyes="">
          <circle cx="28" cy="34" r="4.8" fill="var(--site-paper)" />
          <circle cx="52" cy="34" r="4.8" fill="var(--site-paper)" />
        </g>
        <path
          fill="var(--site-paper)"
          d="M 34 45 L 46 45 A 6 6 0 0 1 34 45 Z"
        />
      </g>
    </svg>
  );
}

/**
 * Semicircular peeking mascot tab SVG (bottom-left edge on both desktop and mobile).
 */
export function PeekingMascotSvg({
  className,
  orientation = "right",
}: {
  className?: string;
  orientation?: "right" | "down";
}) {
  if (orientation === "down") {
    return (
      <svg
        viewBox="0 0 88 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          fill="var(--site-primary)"
          d="M 0 0 L 88 0 L 88 8 A 44 44 0 0 1 0 8 Z"
        />
        <g data-track-eyes="">
          <circle cx="30" cy="24" r="4.6" fill="var(--site-surface)" />
          <circle cx="58" cy="24" r="4.6" fill="var(--site-surface)" />
        </g>
        <path
          fill="var(--site-surface)"
          d="M 37.5 14.5 L 50.5 14.5 A 6.5 6.5 0 0 0 37.5 14.5 Z"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 56 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="var(--site-primary)"
        d="M 0 0 L 12 0 A 44 44 0 0 1 12 88 L 0 88 Z"
      />
      <g data-track-eyes="">
        <circle cx="26" cy="31" r="4.6" fill="var(--site-surface)" />
        <circle cx="26" cy="57" r="4.6" fill="var(--site-surface)" />
      </g>
      <path
        fill="var(--site-surface)"
        d="M 16.5 38 L 16.5 50 A 6 6 0 0 1 16.5 38 Z"
      />
    </svg>
  );
}

/**
 * Accent rule beneath the hero headline.
 */
export function HeadlineFlourishSvg({
  className,
  ...rest
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 280 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path
        data-flourish-path=""
        d="M 6 13 H 274"
        stroke="var(--site-brand)"
        strokeWidth="6"
        strokeDasharray="280"
        strokeDashoffset="280"
      />
    </svg>
  );
}
