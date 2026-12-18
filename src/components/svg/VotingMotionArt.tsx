import type { VoteChoice } from "@/lib/voting-types";

export function BlueprintOrbitBgSvg({
  theme = "light",
  className,
}: {
  theme?: "light" | "dark";
  className?: string;
}) {
  if (theme === "dark") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={`pointer-events-none fixed inset-0 h-full w-full ${className || ""}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="screen-field-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--site-screen-base)" />
            <stop offset="0.55" stopColor="var(--site-screen-raised)" />
            <stop offset="1" stopColor="var(--site-screen-base)" />
          </linearGradient>
          <pattern
            id="screen-blueprint-grid"
            width="120"
            height="120"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 120 0 H 0 V 120"
              fill="none"
              stroke="color-mix(in srgb, var(--site-on-dark) 5.5%, transparent)"
              strokeWidth="1"
            />
          </pattern>
          <pattern
            id="screen-blueprint-dots"
            width="30"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.15" fill="color-mix(in srgb, var(--site-on-dark) 20%, transparent)" />
          </pattern>
        </defs>
        <rect width="1440" height="900" fill="url(#screen-field-grad)" />
        <rect width="1440" height="900" fill="url(#screen-blueprint-grid)" />
        <rect width="1440" height="900" fill="url(#screen-blueprint-dots)" />
        {/* Rectilinear blueprint frame + crop ticks (no orbiting circles) */}
        <g>
          <rect
            x="26"
            y="26"
            width="1388"
            height="848"
            fill="none"
            stroke="color-mix(in srgb, var(--site-on-dark) 13%, transparent)"
            strokeWidth="1.4"
          />
          <path
            d="M 26 78 V 26 H 78 M 1362 26 H 1414 V 78 M 26 822 V 874 H 78 M 1362 874 H 1414 V 822"
            fill="none"
            stroke="color-mix(in srgb, var(--site-on-dark) 60%, transparent)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 1386 420 H 1418 M 1402 404 V 436 M 22 420 H 54 M 38 404 V 436"
            fill="none"
            stroke="color-mix(in srgb, var(--site-on-dark) 38%, transparent)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M 1120 42 V 28 M 1144 42 V 28 M 1168 42 V 28 M 1192 42 V 34"
            fill="none"
            stroke="color-mix(in srgb, var(--site-on-dark) 28%, transparent)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  const dotFill = "color-mix(in srgb, var(--site-ink) 14%, transparent)";
  const lineStroke = "color-mix(in srgb, var(--site-brand) 10%, transparent)";
  const patternId = "orbit-dots-light";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className || ""}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id={patternId}
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.15" fill={dotFill} />
        </pattern>
      </defs>
      <rect width="1440" height="900" fill={`url(#${patternId})`} />
      <circle
        cx="1310"
        cy="120"
        r="210"
        fill="none"
        stroke={lineStroke}
        strokeWidth="1.5"
        strokeDasharray="8 10"
      />
      <circle
        cx="1310"
        cy="120"
        r="142"
        fill="none"
        stroke={lineStroke}
        strokeWidth="1"
      />
      <circle
        cx="120"
        cy="780"
        r="240"
        fill="none"
        stroke={lineStroke}
        strokeWidth="1.5"
        strokeDasharray="6 12"
      />
      <path
        d="M 48 64 H 84 M 66 46 V 82 M 1356 818 H 1392 M 1374 800 V 836"
        stroke={lineStroke}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BallotBoxHeroSvg({
  mode = "idle",
  progress = 0,
  className,
}: {
  mode?: "idle" | "typing" | "success";
  progress?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const slipOffset =
    mode === "success" ? 30 : mode === "typing" ? clamped * 22 : 0;

  return (
    <svg
      viewBox="0 0 180 144"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ambient orbital arc */}
      <circle
        cx="90"
        cy="76"
        r="62"
        stroke="var(--site-rose)"
        strokeWidth="2"
        strokeDasharray="6 6"
      />

      {/* Radial celebration sparks */}
      <g data-spark-group="">
        <path
          data-spark=""
          d="M 32 34 L 22 24 Z"
          stroke="var(--site-brand)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="18"
          strokeDashoffset={mode === "success" ? 0 : 18}
        />
        <path
          data-spark=""
          d="M 148 34 L 158 24 Z"
          stroke="var(--site-brand)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="18"
          strokeDashoffset={mode === "success" ? 0 : 18}
        />
        <path
          data-spark=""
          d="M 24 66 L 12 66 Z"
          stroke="var(--site-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="14"
          strokeDashoffset={mode === "success" ? 0 : 14}
        />
        <path
          data-spark=""
          d="M 156 66 L 168 66 Z"
          stroke="var(--site-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="14"
          strokeDashoffset={mode === "success" ? 0 : 14}
        />
      </g>

      {/* Ballot slip sliding into slot */}
      <g
        data-ballot-slip=""
        style={{
          transform: `translateY(${slipOffset}px)`,
          transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <rect
          x="60"
          y="16"
          width="60"
          height="52"
          fill="var(--site-paper)"
          stroke="var(--site-ink)"
          strokeWidth="2.5"
        />
        <path
          d="M 72 30 H 108 M 72 40 H 98"
          stroke="var(--site-rose)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="80" cy="52" r="5" fill="var(--site-brand)" />
        <path
          d="M 77.5 52 L 79.3 53.8 L 83 50.2"
          stroke="var(--site-paper)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Ballot box body */}
      <rect
        x="32"
        y="58"
        width="116"
        height="76"
        fill="var(--site-paper)"
        stroke="var(--site-ink)"
        strokeWidth="3"
      />
      {/* Top fascia */}
      <rect
        x="32"
        y="58"
        width="116"
        height="20"
        fill="var(--site-rose)"
        stroke="var(--site-ink)"
        strokeWidth="3"
      />
      {/* Ballot slot */}
      <rect
        data-ballot-slot=""
        x="52"
        y="65"
        width="76"
        height="7"
        fill="var(--site-primary)"
      />

      {/* Mascot crest on box front */}
      <path
        fill="var(--site-ink)"
        d="M 72 106 A 18 18 0 0 1 108 106 L 108 133 L 94 133 L 94 118 A 4 4 0 0 0 86 118 L 86 133 L 72 133 Z"
      />
      <g data-track-eyes="">
        <circle cx="83" cy="103" r="2.5" fill="var(--site-surface)" />
        <circle cx="97" cy="103" r="2.5" fill="var(--site-surface)" />
      </g>
      <path
        fill="var(--site-surface)"
        d="M 86.5 109.5 L 93.5 109.5 A 3.5 3.5 0 0 1 86.5 109.5 Z"
      />
    </svg>
  );
}

export function OfficialSealStampSvg({
  label = "匿名封存",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 112 112"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="6"
        y="6"
        width="100"
        height="100"
        fill="var(--site-rose-soft)"
        stroke="var(--site-ink)"
        strokeWidth="2.4"
      />
      <rect
        x="13"
        y="13"
        width="86"
        height="86"
        stroke="var(--site-brand)"
        strokeWidth="2"
        strokeDasharray="5 4"
      />
      <circle cx="56" cy="46" r="18" fill="var(--site-brand)" />
      <path
        d="M 48 46.5 L 53.5 52 L 64.5 40.5"
        stroke="var(--site-paper)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="24" y="69" width="64" height="20" fill="var(--site-ink)" />
      <text
        x="56"
        y="83"
        textAnchor="middle"
        fill="var(--site-paper)"
        fontSize="11"
        fontWeight="600"
      >
        {label}
      </text>
    </svg>
  );
}

export function AnimatedStepRailSvg({
  currentIndex,
  labels,
  className,
}: {
  currentIndex: number;
  labels: readonly string[];
  className?: string;
}) {
  const safeIndex = Math.max(0, Math.min(labels.length - 1, currentIndex));
  const ratio =
    labels.length > 1 ? safeIndex / (labels.length - 1) : 1;

  return (
    <div className={className}>
      <div className="relative flex items-center justify-between gap-2">
        <svg
          viewBox="0 0 360 12"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-3.5 right-6 left-6 h-2 w-[calc(100%-3rem)]"
          aria-hidden="true"
        >
          <rect x="0" y="3" width="360" height="6" fill="var(--site-rose)" />
          <rect
            data-step-progress=""
            x="0"
            y="3"
            width="360"
            height="6"
            fill="var(--site-brand)"
            style={{
              transformOrigin: "0% 50%",
              transform: `scaleX(${ratio})`,
              transition: "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </svg>

        {labels.map((label, idx) => {
          const isCurrent = idx === safeIndex;
          const isDone = idx < safeIndex;
          return (
            <div
              key={label}
              className="relative z-10 flex flex-col items-center gap-1"
            >
              <span
                className={`font-code flex h-7 w-7 items-center justify-center border-[1.5px] text-[12px] transition-colors ${
                  isCurrent
                    ? "border-ink bg-brand text-paper shadow-[-2px_2px_0_var(--site-ink)]"
                    : isDone
                      ? "border-ink bg-rose text-ink"
                      : "border-ink/20 bg-paper text-muted"
                }`}
              >
                {isDone ? "✓" : idx + 1}
              </span>
              <span
                className={`text-[11px] whitespace-nowrap ${
                  isCurrent ? "text-ink" : "text-muted"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function QrScannerFrameSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className || ""}`}
      aria-hidden="true"
    >
      {/* 4 Architectural Corner Brackets */}
      <g data-qr-corner="">
        <path
          d="M 10 42 V 10 H 42"
          stroke="var(--site-brand)"
          strokeWidth="4"
        />
        <path
          d="M 218 10 H 250 V 42"
          stroke="var(--site-brand)"
          strokeWidth="4"
        />
        <path
          d="M 10 218 V 250 H 42"
          stroke="var(--site-brand)"
          strokeWidth="4"
        />
        <path
          d="M 218 250 H 250 V 218"
          stroke="var(--site-brand)"
          strokeWidth="4"
        />
      </g>
      {/* Smooth GPU scanline */}
      <rect
        data-qr-scanline=""
        x="18"
        y="24"
        width="224"
        height="3"
        fill="var(--site-brand)"
        fillOpacity="0.45"
      />
    </svg>
  );
}

export function ProgressGaugeSvg({
  percent,
  sizeClass = "h-24 w-24",
}: {
  percent: number;
  sizeClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className={`relative flex shrink-0 items-center justify-center ${sizeClass}`}>
      <svg
        viewBox="0 0 96 96"
        className="h-full w-full"
        aria-hidden="true"
      >
        {/* Radial ticks */}
        {Array.from({ length: 24 }).map((_, idx) => {
          const angle = (idx * 15 * Math.PI) / 180;
          const x1 = 48 + Math.cos(angle) * 42;
          const y1 = 48 + Math.sin(angle) * 42;
          const x2 = 48 + Math.cos(angle) * 45;
          const y2 = 48 + Math.sin(angle) * 45;
          return (
            <line
              key={idx}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke="var(--site-rose)"
              strokeWidth={idx % 6 === 0 ? "2" : "1.2"}
              strokeLinecap="round"
            />
          );
        })}

        <g transform="rotate(-90 48 48)">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="var(--site-rose)"
            strokeWidth="8"
          />
          <circle
            data-gauge-arc=""
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="var(--site-brand)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
        </g>
      </svg>
      <span className="font-code absolute text-[16px] text-ink">
        {clamped}%
      </span>
    </div>
  );
}

/**
 * Ceremony emblem with the full mascot inside the square plaque.
 */
export function CeremonyEmblemSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Offset shadow */}
      <rect x="8" y="22" width="168" height="168" fill="var(--site-brand)" />
      <rect
        x="20"
        y="8"
        width="168"
        height="168"
        fill="var(--site-paper)"
        stroke="var(--site-ink)"
        strokeWidth="4"
      />
      {/* Inner tile */}
      <rect
        x="38"
        y="26"
        width="132"
        height="132"
        fill="var(--site-rose-soft)"
        stroke="var(--site-ink)"
        strokeOpacity="0.14"
        strokeWidth="2"
      />
      {/* Mascot A fully contained (legs end at y≈125, tile ends at y=158) */}
      <g transform="translate(69.6 42) scale(0.86)">
        <path
          fill="var(--site-primary)"
          d="M 4 38 A 36 36 0 0 1 76 38 L 76 96 L 45 96 L 45 66 A 5 5 0 0 0 35 66 L 35 96 L 4 96 Z"
        />
        <g data-mascot-eyes="">
          <circle cx="28" cy="34" r="4.8" fill="var(--site-rose-soft)" />
          <circle cx="52" cy="34" r="4.8" fill="var(--site-rose-soft)" />
        </g>
        <path
          fill="var(--site-rose-soft)"
          d="M 34 45 L 46 45 A 6 6 0 0 1 34 45 Z"
        />
      </g>
      {/* Grounding baseline */}
      <path
        d="M 72 142 H 136"
        stroke="var(--site-ink)"
        strokeOpacity="0.22"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 7"
      />
      <rect x="94" y="139" width="20" height="6" fill="var(--site-brand)" />
    </svg>
  );
}

/**
 * Registration corner brackets overlaid on tactile paper panels.
 */
export function PanelCornerMarksSvg({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const stroke = tone === "dark" ? "var(--site-on-dark)" : "var(--site-ink)";
  const positions = [
    { cls: "top-2.5 left-2.5", rotate: 0 },
    { cls: "top-2.5 right-2.5", rotate: 90 },
    { cls: "right-2.5 bottom-2.5", rotate: 180 },
    { cls: "bottom-2.5 left-2.5", rotate: 270 },
  ] as const;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className || ""}`}
    >
      {positions.map((pos) => (
        <svg
          key={pos.cls}
          viewBox="0 0 18 18"
          className={`absolute h-3.5 w-3.5 ${pos.cls}`}
          style={{ transform: `rotate(${pos.rotate}deg)` }}
          fill="none"
        >
          <path
            d="M 2 9 V 2 H 9"
            stroke={stroke}
            strokeOpacity={tone === "dark" ? 0.55 : 0.38}
            strokeWidth="1.8"
          />
        </svg>
      ))}
    </div>
  );
}

/**
 * Live status beacon (pulsing halo driven by GSAP).
 */
export function ScreenLiveDotSvg({
  tone,
  className,
}: {
  tone: "draft" | "open" | "closed" | "loading";
  className?: string;
}) {
  const color =
    tone === "open"
      ? "var(--site-success-on-dark)"
      : tone === "closed"
        ? "var(--site-on-dark)"
        : "var(--site-rose)";
  return (
    <svg
      viewBox="0 0 20 20"
      className={`h-4 w-4 shrink-0 ${className || ""}`}
      aria-hidden="true"
      fill="none"
    >
      <circle
        data-live-halo=""
        cx="10"
        cy="10"
        r="5.2"
        fill={color}
        opacity="0.5"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      />
      <circle cx="10" cy="10" r="3.8" fill={color} />
    </svg>
  );
}

/**
 * Vector loading arc for the screen sync state (GSAP spins the group).
 */
export function ScreenSpinnerSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="28"
        cy="28"
        r="22"
        stroke="var(--site-brand)"
        strokeOpacity="0.14"
        strokeWidth="4"
      />
      <g
        data-screen-spinner=""
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      >
        <path
          d="M 28 6 A 22 22 0 0 1 50 28"
          stroke="var(--site-primary)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Pure-SVG result bar, GSAP animates the fill width via attr width.
 */
export function ResultBarSvg({
  percent,
  className,
}: {
  percent: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const widthText = `${clamped.toFixed(2)}%`;
  return (
    <svg
      className={`block h-2.5 w-full ${className || ""}`}
      fill="none"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="100%" height="10" fill="var(--site-rose)" />
      <rect
        data-result-bar=""
        data-fill-percent={clamped.toFixed(2)}
        x="0"
        y="0"
        width={widthText}
        height="10"
        fill="var(--site-brand)"
      />
    </svg>
  );
}

export function ChoiceMarkSvg({
  choice,
  active,
  className,
}: {
  choice: VoteChoice;
  active: boolean;
  className?: string;
}) {
  if (choice === "agree") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="10"
          cy="10"
          r="6.2"
          stroke="currentColor"
          strokeWidth={active ? "2.4" : "1.8"}
          strokeDasharray="40"
          strokeDashoffset="0"
        />
      </svg>
    );
  }

  if (choice === "disagree") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M 5.5 5.5 L 14.5 14.5 M 14.5 5.5 L 5.5 14.5"
          stroke="currentColor"
          strokeWidth={active ? "2.4" : "1.8"}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M 4.5 10 H 15.5"
        stroke="currentColor"
        strokeWidth={active ? "2.4" : "1.8"}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SidebarBlueprintPatternSvg({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 264 720"
      preserveAspectRatio="xMidYMin slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="sujing-sidebar-dots"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.1" fill="color-mix(in srgb, var(--site-ink) 8%, transparent)" />
        </pattern>
      </defs>
      <rect width="264" height="720" fill="url(#sujing-sidebar-dots)" />
      <circle
        cx="248"
        cy="42"
        r="92"
        stroke="color-mix(in srgb, var(--site-brand) 10%, transparent)"
        strokeWidth="1.4"
        strokeDasharray="6 7"
      />
      <circle
        cx="248"
        cy="42"
        r="58"
        stroke="color-mix(in srgb, var(--site-brand) 8%, transparent)"
        strokeWidth="1"
      />
      <path
        d="M 18 676 H 42 M 30 664 V 688"
        stroke="color-mix(in srgb, var(--site-ink) 9%, transparent)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RoundStatusDialSvg({
  status,
  className,
}: {
  status: "draft" | "open" | "closed";
  className?: string;
}) {
  const orbitStroke =
    status === "open"
      ? "color-mix(in srgb, var(--site-success) 55%, transparent)"
      : status === "closed"
        ? "color-mix(in srgb, var(--site-ink) 30%, transparent)"
        : "color-mix(in srgb, var(--site-brand) 45%, transparent)";

  const innerFill =
    status === "open"
      ? "var(--site-success-soft)"
      : status === "closed"
        ? "var(--site-rose)"
        : "var(--site-rose-soft)";

  const innerStroke = status === "open" ? "var(--site-success)" : "var(--site-ink)";

  return (
    <svg
      viewBox="0 0 44 44"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g
        data-status-orbit=""
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      >
        <circle
          cx="22"
          cy="22"
          r="19"
          stroke={orbitStroke}
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {status === "open" ? (
          <>
            <circle cx="22" cy="3" r="2.1" fill="var(--site-success)" />
            <circle cx="22" cy="41" r="2.1" fill="var(--site-success)" />
          </>
        ) : null}
      </g>

      <circle
        cx="22"
        cy="22"
        r="13.5"
        fill={innerFill}
        stroke={innerStroke}
        strokeWidth="1.5"
      />

      {status === "draft" ? (
        <path
          d="M 16.5 19 H 27.5 M 16.5 25 H 24.5"
          stroke="var(--site-brand)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : status === "open" ? (
        <>
          <circle
            cx="22"
            cy="22"
            r="7.2"
            stroke="var(--site-success)"
            strokeOpacity="0.4"
            strokeWidth="1.4"
          />
          <circle cx="22" cy="22" r="3.6" fill="var(--site-success)" />
        </>
      ) : (
        <path
          d="M 17 22.3 L 20.4 25.7 L 27.2 18.8"
          stroke="var(--site-ink)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
