export type IntroPhase = "boot" | "playing" | "wiping" | "complete";

export const INTRO_BREAKPOINT_PX = 768;

export const INTRO_EASES = {
  letterPop:
    "M0,0 C0.12,0.88 0.24,1.12 0.44,1.06 0.62,1.01 0.8,0.995 1,1",
  curtainWipe:
    "M0,0 C0.16,0.02 0.22,0.52 0.36,0.84 0.52,0.97 0.78,1 1,1",
  heroReveal: "M0,0 C0.12,0.68 0.28,0.96 1,1",
} as const;

export const INTRO_TIMING = {
  mascotDelay: 0.1,
  mascotPop: 0.68,
  eyesAlign: 0.38,
  eyeBlink: 0.08,
  lettersPop: 0.62,
  lettersStagger: 0.08,
  holdDuration: 0.38,
  curtainWipe: 0.68,
  wordmarkLift: 0.48,
  heroOverlap: 0.24,
} as const;
