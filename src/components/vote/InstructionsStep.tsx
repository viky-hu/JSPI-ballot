"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { MOTION_EASES, ensureMotionEases, prefersReducedMotion } from "@/lib/motion";
import type { BallotConfig } from "@/lib/voting-types";
import { HeadlineFlourishSvg } from "@/components/svg/BallotGlyphs";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/svg/UiIcons";

interface InstructionsStepProps {
  ballot: BallotConfig;
  onStart: () => void;
}

export function InstructionsStep({ ballot, onStart }: InstructionsStepProps) {
  const scopeRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = scopeRef.current;
      if (!root) return;
      ensureMotionEases();
      const select = gsap.utils.selector(root);
      const cards = select<HTMLElement>("[data-instruction-card]");
      const flourish = select<SVGPathElement>("[data-flourish-path]")[0];

      if (prefersReducedMotion()) {
        gsap.set(cards, { autoAlpha: 1, y: 0 });
        if (flourish) gsap.set(flourish, { strokeDashoffset: 0 });
        return;
      }

      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 20, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.1,
          ease: MOTION_EASES.pop,
          clearProps: "willChange",
        },
      );

      if (flourish) {
        gsap.fromTo(
          flourish,
          { strokeDashoffset: 280 },
          { strokeDashoffset: 0, duration: 0.55, delay: 0.15, ease: "power2.out" },
        );
      }
    },
    { scope: scopeRef },
  );

  return (
    <section ref={scopeRef} className="mx-auto w-full max-w-[680px]">
      <div className="mb-5 text-center sm:text-left">
        <h1 className="relative m-0 inline-block text-[26px] leading-tight font-normal text-[#102448] sm:text-[30px]">
          投票说明
          <HeadlineFlourishSvg className="pointer-events-none absolute -bottom-2 left-0 w-full" />
        </h1>
        <p className="mt-3 mb-0 text-[15px] text-[#526380]">
          请阅读以下两张选票的规则说明后，再开始填写选票
        </p>
      </div>

      <div className="space-y-4">
        <article data-instruction-card="" className="card-tactile p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[19px] font-normal text-[#102448]">
              一、{ballot.ballotTitle}
            </h2>
            <span className="rounded-full border border-[#102448] bg-[#DCE6FF] px-3 py-1 text-[13px] text-[#102448]">
              最多同意 {ballot.maxApprovals} 名
            </span>
          </div>
          <ul className="mt-3.5 mb-0 list-none space-y-2 p-0 text-[14px] leading-relaxed text-[#526380] sm:text-[15px]">
            {ballot.rules.map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <CheckCircleIcon className="mt-1 h-4 w-4 shrink-0 text-[#3152F4]" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </article>

        <article data-instruction-card="" className="card-tactile p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[19px] font-normal text-[#102448]">
              二、{ballot.secondBallot.ballotTitle}
            </h2>
            <span className="rounded-full border border-[#102448] bg-[#E9F0FF] px-3 py-1 text-[13px] text-[#102448]">
              最多同意 {ballot.secondBallot.maxApprovals} 名
            </span>
          </div>
          <ul className="mt-3.5 mb-0 list-none space-y-2 p-0 text-[14px] leading-relaxed text-[#526380] sm:text-[15px]">
            {ballot.secondBallot.rules.map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <CheckCircleIcon className="mt-1 h-4 w-4 shrink-0 text-[#3152F4]" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onStart}
          className="pill-tactile--blue-shadow flex min-h-14 w-full cursor-pointer items-center justify-center gap-2.5 bg-[#102448] px-6 py-4 text-[17px] text-[#FFFFFF]"
        >
          <span>开始填写选票</span>
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
