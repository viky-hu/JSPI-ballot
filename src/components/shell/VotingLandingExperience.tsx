"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { EYEBROW_TEXT, SHELL_NOTICES } from "@/config/site";
import { requestVotingJson } from "@/lib/voting-client";
import type { PublicState } from "@/lib/voting-types";
import { BallotIntroOverlay } from "@/components/intro/BallotIntroOverlay";
import {
  INTRO_BREAKPOINT_PX,
  INTRO_EASES,
  INTRO_TIMING,
  type IntroPhase,
} from "@/components/intro/intro-config";
import { HeaderNav } from "./HeaderNav";
import { HeroShell } from "./HeroShell";
import { GuideModal, QuickCodeModal } from "./LandingModals";

gsap.registerPlugin(CustomEase, useGSAP);

export function VotingLandingExperience() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<IntroPhase>("boot");
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playCount, setPlayCount] = useState(0);
  const [introActive, setIntroActive] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [publicState, setPublicState] = useState<PublicState | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);

  const loadPublicStatus = useCallback(async () => {
    try {
      const data = await requestVotingJson<PublicState>("/api/public");
      setPublicState(data);
      setBackendOffline(false);
    } catch {
      setBackendOffline(true);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPublicStatus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPublicStatus]);

  const showNotice = useCallback((message: string) => {
    setNoticeText(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setNoticeText(null);
    }, 3400);
  }, []);

  const handleSelectAction = useCallback(
    (id: string) => {
      setMenuOpen(false);
      if (id === "vote" || id === "hall") {
        router.push("/vote");
        return;
      }
      if (id === "screen") {
        router.push("/screen");
        return;
      }
      if (id === "admin" || id === "create") {
        router.push("/admin");
        return;
      }
      if (id === "code") {
        setCodeModalOpen(true);
        void loadPublicStatus();
        return;
      }
      if (id === "guide") {
        setGuideModalOpen(true);
        return;
      }
      showNotice(
        SHELL_NOTICES[id] ??
          "当前为「苏警众选」通用投票平台主页面，请选择上方功能入口。",
      );
    },
    [loadPublicStatus, router, showNotice],
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const handleReplayIntro = useCallback(() => {
    if (phaseRef.current !== "complete") return;
    setMenuOpen(false);
    setNoticeText(null);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setPlayCount((c) => c + 1);
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const select = gsap.utils.selector(root);
      const overlay = select<HTMLElement>("[data-intro-overlay]")[0];
      const header = select<HTMLElement>("[data-header-reveal]")[0];
      const heroItems = select<HTMLElement>("[data-hero-stagger]");
      const flourishPath = select<SVGPathElement>("[data-flourish-path]")[0];
      const peekingMascots = select<HTMLElement>("[data-peeking-mascot]");

      const setPhase = (nextPhase: IntroPhase) => {
        phaseRef.current = nextPhase;
        root.dataset.introPhase = nextPhase;
        setIntroActive(nextPhase !== "complete");
      };

      const letterPopEase = CustomEase.create(
        "sujing-letter-pop",
        INTRO_EASES.letterPop,
      );
      const curtainWipeEase = CustomEase.create(
        "sujing-curtain-wipe",
        INTRO_EASES.curtainWipe,
      );
      const heroRevealEase = CustomEase.create(
        "sujing-hero-reveal",
        INTRO_EASES.heroReveal,
      );

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: `(min-width: ${INTRO_BREAKPOINT_PX}px)`,
          isMobile: `(max-width: ${INTRO_BREAKPOINT_PX - 1}px)`,
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions as {
            isDesktop: boolean;
            isMobile: boolean;
            reduceMotion: boolean;
          };

          if (reduceMotion) {
            if (overlay) {
              gsap.set(overlay, { autoAlpha: 0, display: "none" });
            }
            gsap.set([header, heroItems, peekingMascots], {
              autoAlpha: 1,
              x: 0,
              y: 0,
              scale: 1,
              clearProps: "willChange",
            });
            if (flourishPath) {
              gsap.set(flourishPath, { strokeDashoffset: 0 });
            }
            setPhase("complete");
            return;
          }

          setPhase("playing");

          // Prepare base curtain & hero initial hidden state cleanly
          if (overlay) {
            gsap.set(overlay, {
              display: "block",
              autoAlpha: 1,
              clipPath: "inset(0% 0% 0% 0%)",
              willChange: "clip-path",
            });
          }
          gsap.set(header, { autoAlpha: 0, y: -14, willChange: "transform,opacity" });
          gsap.set(heroItems, { autoAlpha: 0, y: 24, willChange: "transform,opacity" });
          gsap.set(peekingMascots, { autoAlpha: 0 });
          if (flourishPath) {
            gsap.set(flourishPath, { strokeDashoffset: 280 });
          }

          const master = gsap.timeline({
            onComplete: () => {
              if (overlay) {
                gsap.set(overlay, {
                  display: "none",
                  autoAlpha: 0,
                  clearProps: "willChange",
                });
              }
              gsap.set([header, heroItems, peekingMascots], {
                clearProps: "willChange",
              });
              setPhase("complete");
            },
          });

          if (isDesktop) {
            const desktopWordmark = select<HTMLElement>(
              "[data-intro-desktop-wordmark]",
            )[0];
            const desktopLetters = select<HTMLElement>("[data-intro-letter]");
            const mascotLetter = select<HTMLElement>(
              '[data-intro-letter][data-letter-role="mascot"]',
            )[0];
            const peerLetters = select<HTMLElement>(
              '[data-intro-letter][data-letter-role="peer"]',
            );
            const mascotEyes = mascotLetter
              ? mascotLetter.querySelector<SVGGElement>("[data-mascot-eyes]")
              : null;
            const mascotEyeCircles = mascotLetter
              ? mascotLetter.querySelectorAll<SVGCircleElement>("[data-mascot-eye]")
              : [];

            gsap.set(desktopWordmark, {
              y: 0,
              autoAlpha: 1,
              willChange: "transform,opacity",
            });
            gsap.set(desktopLetters, {
              yPercent: 125,
              rotation: 0,
              scaleY: 0.94,
              transformOrigin: "50% 100%",
              willChange: "transform",
            });

            if (mascotEyes) {
              gsap.set(mascotEyes, { x: 7, y: -9 });
            }
            if (mascotEyeCircles.length) {
              gsap.set(mascotEyeCircles, { scaleY: 1 });
            }

            // Stage 1: Mascot "A" peeks in first & eyes center + quick blink
            master
              .to(
                mascotLetter,
                {
                  yPercent: 0,
                  scaleY: 1,
                  duration: INTRO_TIMING.mascotPop,
                  ease: letterPopEase,
                },
                INTRO_TIMING.mascotDelay,
              );

            if (mascotEyes) {
              master.to(
                mascotEyes,
                {
                  x: 0,
                  y: 0,
                  duration: INTRO_TIMING.eyesAlign,
                  ease: "power2.out",
                },
                `>-0.22`,
              );
            }

            if (mascotEyeCircles.length) {
              master
                .to(mascotEyeCircles, {
                  scaleY: 0.14,
                  duration: INTRO_TIMING.eyeBlink,
                  ease: "power2.in",
                })
                .to(mascotEyeCircles, {
                  scaleY: 1,
                  duration: INTRO_TIMING.eyeBlink + 0.04,
                  ease: "power2.out",
                });
            }

            // Stage 2: Remaining B-L-L-O-T spring upward staggered with gentle tilt settle
            master.to(
              peerLetters,
              {
                yPercent: 0,
                scaleY: 1,
                keyframes: [
                  {
                    rotation: (_index: number, el: HTMLElement) =>
                      Number(el.dataset.tilt || 0),
                    duration: INTRO_TIMING.lettersPop * 0.55,
                  },
                  {
                    rotation: 0,
                    duration: INTRO_TIMING.lettersPop * 0.45,
                  },
                ],
                duration: INTRO_TIMING.lettersPop,
                stagger: { each: INTRO_TIMING.lettersStagger, from: "start" },
                ease: letterPopEase,
              },
              ">-0.08",
            );

            // Sympathetic tiny hop on mascot A as peers land
            master.to(
              mascotLetter,
              {
                keyframes: [
                  { yPercent: -5, duration: 0.14, ease: "power2.out" },
                  { yPercent: 0, duration: 0.22, ease: "power2.inOut" },
                ],
              },
              "<+0.12",
            );

            // Stage 3: Straight-edge upward curtain wipe + wordmark lift & fade
            master
              .addLabel("wipe", `+=${INTRO_TIMING.holdDuration}`)
              .call(() => setPhase("wiping"), undefined, "wipe")
              .to(
                overlay,
                {
                  clipPath: "inset(0% 0% 100% 0%)",
                  duration: INTRO_TIMING.curtainWipe,
                  ease: curtainWipeEase,
                },
                "wipe",
              )
              .to(
                desktopWordmark,
                {
                  y: "-42vh",
                  autoAlpha: 0,
                  duration: INTRO_TIMING.wordmarkLift,
                  ease: "power2.in",
                },
                "wipe",
              );
          } else {
            // Mobile Choreography: Giant bottom Mascot A peeks + top compact BALLOT row pops in
            const mobileTop = select<HTMLElement>("[data-intro-mobile-top]")[0];
            const mobileTopLetters = select<HTMLElement>(
              "[data-mobile-top-letter]",
            );
            const mobileMascot = select<HTMLElement>(
              "[data-intro-mobile-mascot]",
            )[0];
            const mobileEyes = mobileMascot
              ? mobileMascot.querySelector<SVGGElement>("[data-mascot-eyes]")
              : null;
            const mobileEyeCircles = mobileMascot
              ? mobileMascot.querySelectorAll<SVGCircleElement>("[data-mascot-eye]")
              : [];

            gsap.set(mobileTop, { y: 0, autoAlpha: 1, willChange: "transform,opacity" });
            gsap.set(mobileTopLetters, {
              yPercent: 120,
              autoAlpha: 0,
              willChange: "transform,opacity",
            });
            gsap.set(mobileMascot, {
              yPercent: 115,
              willChange: "transform",
            });

            if (mobileEyes) {
              gsap.set(mobileEyes, { x: 6, y: -8 });
            }
            if (mobileEyeCircles.length) {
              gsap.set(mobileEyeCircles, { scaleY: 1 });
            }

            // Stage 1 (Mobile): Giant bottom mascot rises + eyes align & blink
            master.to(
              mobileMascot,
              {
                yPercent: 0,
                duration: INTRO_TIMING.mascotPop,
                ease: letterPopEase,
              },
              INTRO_TIMING.mascotDelay,
            );

            if (mobileEyes) {
              master.to(
                mobileEyes,
                {
                  x: 0,
                  y: 0,
                  duration: INTRO_TIMING.eyesAlign,
                  ease: "power2.out",
                },
                ">-0.22",
              );
            }

            if (mobileEyeCircles.length) {
              master
                .to(mobileEyeCircles, {
                  scaleY: 0.14,
                  duration: INTRO_TIMING.eyeBlink,
                  ease: "power2.in",
                })
                .to(mobileEyeCircles, {
                  scaleY: 1,
                  duration: INTRO_TIMING.eyeBlink + 0.04,
                  ease: "power2.out",
                });
            }

            // Stage 2 (Mobile): Compact BALLOT row at top pops in staggered
            master.to(
              mobileTopLetters,
              {
                yPercent: 0,
                autoAlpha: 1,
                duration: 0.52,
                stagger: { each: 0.065, from: "start" },
                ease: letterPopEase,
              },
              ">-0.14",
            );

            // Stage 3 (Mobile): Upward straight-edge curtain wipe
            master
              .addLabel("wipe", `+=${INTRO_TIMING.holdDuration}`)
              .call(() => setPhase("wiping"), undefined, "wipe")
              .to(
                overlay,
                {
                  clipPath: "inset(0% 0% 100% 0%)",
                  duration: INTRO_TIMING.curtainWipe,
                  ease: curtainWipeEase,
                },
                "wipe",
              )
              .to(
                mobileMascot,
                {
                  y: "-36vh",
                  autoAlpha: 0,
                  duration: INTRO_TIMING.wordmarkLift,
                  ease: "power2.in",
                },
                "wipe",
              )
              .to(
                mobileTop,
                {
                  y: "-18vh",
                  autoAlpha: 0,
                  duration: INTRO_TIMING.wordmarkLift * 0.85,
                  ease: "power2.in",
                },
                "wipe",
              );
          }

          // Stage 4 (Shared): Hero Header + Chinese Headline + CTAs + Flourish + Peeking Mascot
          const desktopPeek = select<HTMLElement>("[data-peeking-desktop]")[0];
          const mobilePeek = select<HTMLElement>("[data-peeking-mobile]")[0];

          master
            .to(
              header,
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.42,
                ease: heroRevealEase,
              },
              `wipe+=${INTRO_TIMING.heroOverlap}`,
            )
            .to(
              heroItems,
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.52,
                stagger: 0.075,
                ease: heroRevealEase,
              },
              "<+0.06",
            );

          if (flourishPath) {
            master.to(
              flourishPath,
              {
                strokeDashoffset: 0,
                duration: 0.55,
                ease: "power2.out",
              },
              "<+0.18",
            );
          }

          if (isDesktop && desktopPeek) {
            master.fromTo(
              desktopPeek,
              { x: -48, autoAlpha: 0 },
              { x: 0, autoAlpha: 1, duration: 0.48, ease: letterPopEase },
              "<+0.12",
            );
          } else if (!isDesktop && mobilePeek) {
            master.fromTo(
              mobilePeek,
              { x: -48, autoAlpha: 0 },
              { x: 0, autoAlpha: 1, duration: 0.48, ease: letterPopEase },
              "<+0.12",
            );
          }

          return () => {
            master.kill();
          };
        },
      );

      // Fine-pointer desktop-only eye tracking for revealed header/peeking mascots
      mm.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const trackEyeGroups = select<SVGGElement>("[data-track-eyes]");
          if (!trackEyeGroups.length) return;

          const xWriters = trackEyeGroups.map((group) =>
            gsap.quickTo(group, "x", { duration: 0.25, ease: "power2.out" }),
          );
          const yWriters = trackEyeGroups.map((group) =>
            gsap.quickTo(group, "y", { duration: 0.25, ease: "power2.out" }),
          );

          const onPointerMove = (event: PointerEvent) => {
            if (phaseRef.current !== "complete") return;
            const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
            const ny = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
            const dx = gsap.utils.clamp(-2.4, 2.4, nx * 2.4);
            const dy = gsap.utils.clamp(-2.4, 2.4, ny * 2.4);
            xWriters.forEach((write) => write(dx));
            yWriters.forEach((write) => write(dy));
          };

          window.addEventListener("pointermove", onPointerMove, { passive: true });
          return () => {
            window.removeEventListener("pointermove", onPointerMove);
          };
        },
      );
    },
    { scope: rootRef, dependencies: [playCount] },
  );

  const eyebrowText = publicState
    ? `${publicState.title} · ${
        publicState.status === "open"
          ? "投票进行中"
          : publicState.status === "closed"
            ? "投票已结束"
            : "等待开始"
      }`
    : EYEBROW_TEXT;

  const eyebrowStatusTone = publicState ? publicState.status : "default";

  return (
    <div
      ref={rootRef}
      data-intro-phase="boot"
      className="relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-[#F5F7FB] text-[#102448]"
    >
      <BallotIntroOverlay />

      <div className="relative z-10 flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden">
        <HeaderNav
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onCloseMenu={() => setMenuOpen(false)}
          onSelectAction={handleSelectAction}
          onReplayIntro={handleReplayIntro}
          introActive={introActive}
        />

        <HeroShell
          onSelectAction={handleSelectAction}
          onReplayIntro={handleReplayIntro}
          introActive={introActive}
          eyebrowText={eyebrowText}
          eyebrowStatusTone={eyebrowStatusTone}
          noticeText={noticeText}
          onDismissNotice={() => setNoticeText(null)}
        />
      </div>

      <QuickCodeModal
        open={codeModalOpen}
        publicState={publicState}
        backendOffline={backendOffline}
        onRefreshStatus={loadPublicStatus}
        onClose={() => setCodeModalOpen(false)}
      />

      <GuideModal
        open={guideModalOpen}
        publicState={publicState}
        onClose={() => setGuideModalOpen(false)}
        onGoVote={() => {
          setGuideModalOpen(false);
          router.push("/vote");
        }}
      />
    </div>
  );
}
