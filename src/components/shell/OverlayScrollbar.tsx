"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { prefersReducedMotion } from "@/lib/motion";

const MIN_THUMB_PX = 48;
const MAX_THUMB_RATIO = 0.65;
const IDLE_DELAY_MS = 1400;

export function OverlayScrollbar() {
  const pathname = usePathname();
  const isDarkSurface = pathname === "/screen";

  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  const metricsRef = useRef({
    scrollable: false,
    maxScroll: 0,
    trackHeight: 0,
    thumbHeight: MIN_THUMB_PX,
    maxThumbTop: 0,
  });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    startScrollTop: number;
  }>({
    active: false,
    pointerId: -1,
    startY: 0,
    startScrollTop: 0,
  });
  const hoveredRef = useRef(false);
  const isFinePointerRef = useRef(true);
  const idleTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!rail || !track || !thumb) return;

    const fineMedia = window.matchMedia("(hover: hover) and (pointer: fine)");
    isFinePointerRef.current = fineMedia.matches;

    const onMediaChange = (event: MediaQueryListEvent) => {
      isFinePointerRef.current = event.matches;
    };
    fineMedia.addEventListener("change", onMediaChange);

    const setRailOpacity = (targetOpacity: number, instant = false) => {
      if (instant || prefersReducedMotion()) {
        gsap.killTweensOf(rail, "opacity");
        gsap.set(rail, { opacity: targetOpacity });
        return;
      }
      gsap.to(rail, {
        opacity: targetOpacity,
        duration: targetOpacity > 0.5 ? 0.16 : 0.36,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const scheduleIdleFade = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        if (
          !metricsRef.current.scrollable ||
          hoveredRef.current ||
          dragRef.current.active
        ) {
          return;
        }
        setRailOpacity(isFinePointerRef.current ? 0.45 : 0);
      }, IDLE_DELAY_MS);
    };

    const updateLayoutAndThumb = (reveal = false) => {
      const docEl = document.documentElement;
      const scrollHeight = Math.max(
        docEl.scrollHeight,
        document.body ? document.body.scrollHeight : 0,
      );
      const viewportHeight = window.innerHeight;
      const maxScroll = Math.max(0, scrollHeight - viewportHeight);
      const scrollable = maxScroll > 4;

      const trackHeight = track.clientHeight;
      if (!scrollable || trackHeight <= 0) {
        metricsRef.current = {
          scrollable: false,
          maxScroll: 0,
          trackHeight,
          thumbHeight: MIN_THUMB_PX,
          maxThumbTop: 0,
        };
        rail.style.pointerEvents = "none";
        setRailOpacity(0, true);
        return;
      }

      const rawThumbHeight = (viewportHeight / scrollHeight) * trackHeight;
      const maxThumbAllowed = Math.max(
        MIN_THUMB_PX,
        trackHeight * MAX_THUMB_RATIO,
      );
      const thumbHeight = Math.min(
        maxThumbAllowed,
        Math.max(MIN_THUMB_PX, rawThumbHeight),
      );
      const maxThumbTop = Math.max(0, trackHeight - thumbHeight);

      metricsRef.current = {
        scrollable: true,
        maxScroll,
        trackHeight,
        thumbHeight,
        maxThumbTop,
      };

      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const thumbTop = progress * maxThumbTop;

      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${thumbTop.toFixed(2)}px, 0)`;

      rail.style.pointerEvents = isFinePointerRef.current ? "auto" : "none";

      if (reveal || hoveredRef.current || dragRef.current.active) {
        setRailOpacity(1);
        scheduleIdleFade();
      } else {
        setRailOpacity(isFinePointerRef.current ? 0.45 : 0);
      }
    };

    const scheduleUpdate = (reveal: boolean) => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateLayoutAndThumb(reveal);
      });
    };

    const onScroll = () => scheduleUpdate(true);
    const onResize = () => scheduleUpdate(false);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    const resizeObserver = new ResizeObserver(() => scheduleUpdate(false));
    resizeObserver.observe(document.documentElement);
    if (document.body) resizeObserver.observe(document.body);

    const mutationObserver = new MutationObserver(() => scheduleUpdate(false));
    if (document.body) {
      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden", "class", "style"],
      });
    }

    const initFrame = window.requestAnimationFrame(() => {
      updateLayoutAndThumb(false);
    });

    return () => {
      window.cancelAnimationFrame(initFrame);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      fineMedia.removeEventListener("change", onMediaChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  function applyRailActiveVisual(active: boolean) {
    const rail = railRef.current;
    const track = trackRef.current;
    if (!rail || !track) return;
    if (!metricsRef.current.scrollable) return;
    if (active) {
      gsap.to(rail, {
        opacity: 1,
        duration: prefersReducedMotion() ? 0 : 0.16,
        overwrite: "auto",
      });
    } else {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        if (
          !metricsRef.current.scrollable ||
          hoveredRef.current ||
          dragRef.current.active
        ) {
          return;
        }
        gsap.to(rail, {
          opacity: isFinePointerRef.current ? 0.45 : 0,
          duration: prefersReducedMotion() ? 0 : 0.36,
          overwrite: "auto",
        });
      }, IDLE_DELAY_MS);
    }
  }

  function handleThumbPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!isFinePointerRef.current || !metricsRef.current.scrollable) return;
    event.preventDefault();
    event.stopPropagation();

    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startY: event.clientY,
      startScrollTop: window.scrollY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    document.body.style.userSelect = "none";
    applyRailActiveVisual(true);
  }

  function handleThumbPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const metrics = metricsRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    if (metrics.maxThumbTop <= 0 || metrics.maxScroll <= 0) return;

    const deltaY = event.clientY - drag.startY;
    const scrollDelta = (deltaY / metrics.maxThumbTop) * metrics.maxScroll;
    const nextTop = Math.min(
      metrics.maxScroll,
      Math.max(0, drag.startScrollTop + scrollDelta),
    );
    window.scrollTo({ top: nextTop, behavior: "instant" as ScrollBehavior });
  }

  function handleThumbPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active || dragRef.current.pointerId !== event.pointerId) {
      return;
    }
    dragRef.current.active = false;
    dragRef.current.pointerId = -1;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    document.body.style.userSelect = "";
    applyRailActiveVisual(false);
  }

  function handleTrackPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!isFinePointerRef.current || !metricsRef.current.scrollable) return;
    if (
      thumbRef.current &&
      (event.target === thumbRef.current ||
        thumbRef.current.contains(event.target as Node))
    ) {
      return;
    }
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const clickY = event.clientY - rect.top;
    const { thumbHeight, maxThumbTop, maxScroll } = metricsRef.current;
    if (maxThumbTop <= 0 || maxScroll <= 0) return;
    const targetThumbTop = Math.min(
      maxThumbTop,
      Math.max(0, clickY - thumbHeight / 2),
    );
    const targetScroll = (targetThumbTop / maxThumbTop) * maxScroll;
    window.scrollTo({
      top: targetScroll,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  return (
    <div
      ref={railRef}
      aria-hidden="true"
      onPointerEnter={() => {
        if (!isFinePointerRef.current) return;
        hoveredRef.current = true;
        applyRailActiveVisual(true);
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
        if (!dragRef.current.active) applyRailActiveVisual(false);
      }}
      className="group fixed top-2 right-1.5 bottom-2 z-[60] flex w-3.5 justify-end opacity-0 select-none"
      style={{ pointerEvents: "none" }}
    >
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        className={`relative h-full w-1.5 rounded-full transition-[width,background-color] duration-150 md:group-hover:w-2.5 ${
          isDarkSurface
            ? "bg-white/12 md:group-hover:bg-white/20"
            : "bg-[#102448]/10 md:group-hover:bg-[#102448]/16"
        }`}
      >
        <div
          ref={thumbRef}
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerUp}
          onPointerCancel={handleThumbPointerUp}
          className={`absolute top-0 right-0 left-0 flex cursor-grab items-center justify-center rounded-full border transition-colors duration-150 active:cursor-grabbing ${
            isDarkSurface
              ? "border-[#102448]/50 bg-[#93C5FD]/85 shadow-[0_2px_10px_rgba(49,82,244,0.45)] md:hover:bg-[#3152F4]"
              : "border-[#102448] bg-[#102448]/82 shadow-[-1.5px_1.5px_0_#3152F4] md:hover:bg-[#3152F4]"
          }`}
          style={{ height: `${MIN_THUMB_PX}px` }}
        >
          <svg
            viewBox="0 0 8 16"
            className="hidden h-3 w-1.5 opacity-0 transition-opacity duration-150 md:block md:group-hover:opacity-90"
            fill="none"
          >
            <path
              d="M 2 4 H 6 M 2 8 H 6 M 2 12 H 6"
              stroke={isDarkSurface ? "#102448" : "#FFFFFF"}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
