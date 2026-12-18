"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(CustomEase, useGSAP);

let easesInitialized = false;

export function ensureMotionEases() {
  if (easesInitialized || typeof window === "undefined") return;
  easesInitialized = true;
  try {
    CustomEase.create(
      "sujing-pop",
      "M0,0 C0.12,0.88 0.24,1.12 0.44,1.05 0.64,1.01 0.82,0.995 1,1",
    );
    CustomEase.create(
      "sujing-smooth",
      "M0,0 C0.16,0.72 0.32,0.98 1,1",
    );
    CustomEase.create(
      "sujing-stamp",
      "M0,0 C0.14,0.96 0.26,1.18 0.46,1.04 0.68,0.97 0.86,1 1,1",
    );
  } catch {
    // 若 CustomEase 创建失败则自动回退到内置缓动
  }
}

export const MOTION_EASES = {
  pop: "sujing-pop",
  smooth: "sujing-smooth",
  stamp: "sujing-stamp",
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useModalMotion(
  open: boolean,
  backdropRef: RefObject<HTMLElement | null>,
  cardRef: RefObject<HTMLElement | null>,
) {
  useGSAP(
    () => {
      if (!open) return;
      ensureMotionEases();
      const backdrop = backdropRef.current;
      const card = cardRef.current;
      if (prefersReducedMotion()) {
        if (backdrop) gsap.set(backdrop, { autoAlpha: 1 });
        if (card) gsap.set(card, { autoAlpha: 1, y: 0, scale: 1 });
        return;
      }
      if (backdrop) {
        gsap.fromTo(
          backdrop,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.22, ease: "power2.out" },
        );
      }
      if (card) {
        gsap.fromTo(
          card,
          {
            autoAlpha: 0,
            y: 22,
            scale: 0.95,
            willChange: "transform,opacity",
          },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.38,
            ease: MOTION_EASES.pop,
            clearProps: "willChange",
          },
        );
      }
    },
    { dependencies: [open] },
  );
}

export function usePointerEyes(
  scopeRef: RefObject<HTMLElement | null>,
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const root = scopeRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const select = gsap.utils.selector(root);
          const eyeGroups = select<SVGGElement>("[data-track-eyes]");
          if (!eyeGroups.length) return;

          const xWriters = eyeGroups.map((el) =>
            gsap.quickTo(el, "x", { duration: 0.24, ease: "power2.out" }),
          );
          const yWriters = eyeGroups.map((el) =>
            gsap.quickTo(el, "y", { duration: 0.24, ease: "power2.out" }),
          );

          const onMove = (event: PointerEvent) => {
            const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
            const ny = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
            const dx = gsap.utils.clamp(-2.5, 2.5, nx * 2.5);
            const dy = gsap.utils.clamp(-2.5, 2.5, ny * 2.5);
            xWriters.forEach((write) => write(dx));
            yWriters.forEach((write) => write(dy));
          };

          window.addEventListener("pointermove", onMove, { passive: true });
          return () => {
            window.removeEventListener("pointermove", onMove);
          };
        },
      );
    },
    { scope: scopeRef, dependencies },
  );
}

export function shakeElement(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.killTweensOf(el, "x");
  gsap.fromTo(
    el,
    { x: 0 },
    {
      keyframes: [
        { x: -7, duration: 0.055 },
        { x: 7, duration: 0.055 },
        { x: -5, duration: 0.05 },
        { x: 5, duration: 0.05 },
        { x: -2, duration: 0.045 },
        { x: 2, duration: 0.045 },
        { x: 0, duration: 0.05 },
      ],
      ease: "power1.inOut",
      clearProps: "x",
    },
  );
}

export function useAnimatedNumber(target: number, decimals = 0): string {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const [display, setDisplay] = useState(() => safeTarget.toFixed(decimals));
  const proxyRef = useRef({ value: safeTarget });

  useEffect(() => {
    if (prefersReducedMotion()) {
      proxyRef.current.value = safeTarget;
      const id = window.setTimeout(() => {
        setDisplay(safeTarget.toFixed(decimals));
      }, 0);
      return () => window.clearTimeout(id);
    }

    const tween = gsap.to(proxyRef.current, {
      value: safeTarget,
      duration: 0.55,
      ease: "power2.out",
      onUpdate: () => {
        setDisplay(proxyRef.current.value.toFixed(decimals));
      },
      onComplete: () => {
        proxyRef.current.value = safeTarget;
        setDisplay(safeTarget.toFixed(decimals));
      },
    });

    return () => {
      tween.kill();
    };
  }, [safeTarget, decimals]);

  return display;
}
