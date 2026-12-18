"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  MOTION_EASES,
  ensureMotionEases,
  prefersReducedMotion,
  useAnimatedNumber,
  usePointerEyes,
} from "@/lib/motion";
import { chooseDisplayVoteUrl, requestVotingJson } from "@/lib/voting-client";
import type {
  CandidateResult,
  ElectionStatus,
  ScreenState,
  SecondCandidateResult,
  WriteInResult,
} from "@/lib/voting-types";
import { HeadlineFlourishSvg, MascotPlaqueSvg } from "@/components/svg/BallotGlyphs";
import {
  AlertTriangleIcon,
  BallotBoxIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/svg/UiIcons";
import {
  BlueprintOrbitBgSvg,
  CeremonyEmblemSvg,
  OfficialSealStampSvg,
  PanelCornerMarksSvg,
  ProgressGaugeSvg,
  QrScannerFrameSvg,
  ResultBarSvg,
  ScreenLiveDotSvg,
  ScreenSpinnerSvg,
} from "@/components/svg/VotingMotionArt";
import { QrCodeCanvas } from "./QrCodeCanvas";

gsap.registerPlugin(useGSAP);

type ResultTab = "first" | "second";
type ScreenDotTone = "draft" | "open" | "closed" | "loading";

function formatClockText(date: Date): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function WriteInCard({
  writeIns,
  compact = false,
}: {
  writeIns: WriteInResult[];
  compact?: boolean;
}) {
  const visible = writeIns.slice(0, 8);
  return (
    <aside className="relative flex flex-col justify-between rounded-[26px] border-[2px] border-[#102448] bg-[#FFFFFF] p-4 text-[#102448] shadow-[-6px_6px_0_#3152F4] sm:p-5">
      <PanelCornerMarksSvg className="opacity-60" />
      <div className="relative">
        <div className="flex items-center justify-between gap-2 border-b border-[rgba(16,36,72,0.12)] pb-3">
          <h3 className="m-0 text-[18px] font-normal text-[#102448]">
            另选他人
          </h3>
          {writeIns.length > 0 ? (
            <span className="rounded-full border border-[#102448] bg-[#E9F0FF] px-2.5 py-0.5 text-[12px] text-[#102448]">
              共 {writeIns.length} 人
            </span>
          ) : null}
        </div>

        {writeIns.length === 0 ? (
          <div className="py-8 text-center text-[14px] text-[#526380]">
            本次投票没有另选他人
          </div>
        ) : (
          <div
            className={`mt-3 space-y-2 ${compact ? "text-[13px]" : "text-[14px]"}`}
          >
            {visible.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] px-3 py-2"
              >
                <span className="truncate text-[#102448]">{item.name}</span>
                <strong className="font-code shrink-0 font-normal text-[#3152F4]">
                  {item.agree} <small className="text-[#526380]">票</small>
                </strong>
              </div>
            ))}
            {writeIns.length > visible.length ? (
              <p className="mt-2 mb-0 text-[12px] text-[#526380]">
                另有 {writeIns.length - visible.length}{" "}
                位另选人，完整名单见导出结果。
              </p>
            ) : null}
          </div>
        )}
      </div>

      <div className="relative mt-4 flex items-start gap-2 rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#E9F0FF] p-3 text-[12px] leading-relaxed text-[#102448]">
        <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#3152F4]" />
        <span>系统自动汇总，最终结果以选举委员会审核为准。</span>
      </div>
    </aside>
  );
}

function FirstResultRows({ results }: { results: CandidateResult[] }) {
  const maxAgree = Math.max(1, ...results.map((item) => item.agree));
  return (
    <div className="space-y-2.5">
      {results.map((item, idx) => {
        const percent =
          item.agree > 0 ? Math.max(4, (item.agree / maxAgree) * 100) : 0;
        return (
          <div
            key={item.id}
            data-result-row=""
            className="grid grid-cols-[auto_minmax(88px,140px)_1fr_auto] items-center gap-3 rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] px-3.5 py-2.5 sm:gap-4"
          >
            <span className="font-code flex h-7 w-7 items-center justify-center rounded-lg bg-[#102448] text-[12px] text-[#FFFFFF]">
              {idx + 1}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[16px] text-[#102448]">
                  {item.name}
                </span>
                {item.note ? (
                  <span className="shrink-0 rounded-full border border-[#102448]/15 bg-[#DCE6FF] px-1.5 py-0.5 text-[11px] text-[#102448]">
                    {item.note}
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] text-[#526380]">
                不同意 {item.disagree} · 弃权 {item.abstain}
              </div>
            </div>
            <div>
              <ResultBarSvg percent={percent} />
              <div className="mt-1.5 text-[11px] text-[#526380]">
                同意率 {item.rate}%
              </div>
            </div>
            <div className="font-code text-right">
              <strong className="text-[20px] font-normal text-[#102448]">
                {item.agree}
              </strong>
              <span className="ml-1 text-[12px] text-[#526380]">票</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SecondResultGrid({ results }: { results: SecondCandidateResult[] }) {
  const maxAgree = Math.max(1, ...results.map((item) => item.agree));
  return (
    <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
      {results.map((item, idx) => {
        const percent =
          item.agree > 0 ? Math.max(4, (item.agree / maxAgree) * 100) : 0;
        return (
          <div
            key={item.id}
            data-result-row=""
            className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] px-3 py-2"
          >
            <span className="font-code flex h-6 w-6 items-center justify-center rounded-md bg-[#102448] text-[11px] text-[#FFFFFF]">
              {idx + 1}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[15px] text-[#102448]">
                  {item.name}
                </span>
                <span className="truncate rounded-full border border-[#102448]/15 bg-[#DCE6FF] px-2 py-0.5 text-[11px] text-[#102448]">
                  {item.group}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1">
                  <ResultBarSvg percent={percent} className="h-2" />
                </div>
                <span className="font-code shrink-0 text-[11px] text-[#526380]">
                  {item.rate}%
                </span>
              </div>
            </div>
            <div className="font-code text-right">
              <strong className="text-[17px] font-normal text-[#102448]">
                {item.agree}
              </strong>
              <span className="ml-0.5 text-[11px] text-[#526380]">票</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScreenDisplay({
  initialState = null,
}: {
  initialState?: ScreenState | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [screenState, setScreenState] = useState<ScreenState | null>(
    initialState,
  );
  const [connectionIssue, setConnectionIssue] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("first");
  const [clockText, setClockText] = useState<string>("");
  const lastEventAtRef = useRef<number>(0);
  const previousStatusRef = useRef<string | undefined>(initialState?.status);

  usePointerEyes(rootRef);

  const applyState = useCallback((next: ScreenState) => {
    if (!next || !next.ok) return;
    if (next.status === "closed" && previousStatusRef.current !== "closed") {
      setActiveTab("first");
    }
    previousStatusRef.current = next.status;
    lastEventAtRef.current = Date.now();
    setScreenState(next);
    setConnectionIssue(null);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const data = await requestVotingJson<ScreenState>("/api/screen/state");
      applyState(data);
    } catch {
      setConnectionIssue("连接暂时中断，正在自动重连…");
    }
  }, [applyState]);

  useEffect(() => {
    const immediate = window.setTimeout(() => {
      setClockText(formatClockText(new Date()));
    }, 0);
    const clockTimer = window.setInterval(() => {
      setClockText(formatClockText(new Date()));
    }, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(clockTimer);
    };
  }, []);

  useEffect(() => {
    const bootTimer = window.setTimeout(() => {
      void refreshState();
    }, 0);

    let source: EventSource | null = null;
    if (typeof EventSource === "function") {
      source = new EventSource("/api/screen/events");
      source.addEventListener("state", (event) => {
        try {
          applyState(JSON.parse((event as MessageEvent).data) as ScreenState);
        } catch {
          setConnectionIssue("实时消息解析异常，正在自动同步…");
        }
      });
      source.onopen = () => setConnectionIssue(null);
      source.onerror = () => {
        setConnectionIssue("实时同步暂时中断，正在自动重连…");
      };
    }

    const staleTimer = window.setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastEventAtRef.current > 6000
      ) {
        void refreshState();
      }
    }, 3000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshState();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(bootTimer);
      source?.close();
      window.clearInterval(staleTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applyState, refreshState]);

  const status: ElectionStatus | "loading" = screenState
    ? screenState.status
    : "loading";

  // GSAP choreography per screen state & result tab
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      ensureMotionEases();
      const select = gsap.utils.selector(root);
      const markScreenReady = () => {
        root.setAttribute("data-screen-phase", "ready");
      };

      if (prefersReducedMotion()) {
        select<SVGRectElement>("[data-result-bar]").forEach((bar) => {
          gsap.set(bar, {
            attr: { width: `${bar.dataset.fillPercent || 0}%` },
          });
        });
        const flourish = select<SVGPathElement>("[data-flourish-path]")[0];
        if (flourish) gsap.set(flourish, { strokeDashoffset: 0 });
        markScreenReady();
        return;
      }

      // Live beacon halo pulse (all states once synced)
      const halo = select<SVGCircleElement>("[data-live-halo]")[0];
      if (halo) {
        gsap.fromTo(
          halo,
          { scale: 1, autoAlpha: 0.55 },
          {
            scale: 2.4,
            autoAlpha: 0,
            duration: 1.8,
            repeat: -1,
            ease: "power1.out",
            transformOrigin: "50% 50%",
          },
        );
      }

      if (status === "loading") {
        const spinner = select<SVGGElement>("[data-screen-spinner]")[0];
        if (spinner) {
          gsap.to(spinner, {
            rotation: 360,
            duration: 0.9,
            repeat: -1,
            ease: "none",
            transformOrigin: "50% 50%",
          });
        }
        markScreenReady();
        return;
      }

      if (status === "draft") {
        const card = select<HTMLElement>("[data-draft-card]")[0];
        const emblem = select<HTMLElement>("[data-draft-emblem]")[0];
        const reveals = select<HTMLElement>("[data-draft-reveal]");
        const flourish = select<SVGPathElement>("[data-flourish-path]")[0];
        const eyes = select<SVGCircleElement>("[data-draft-card] [data-mascot-eye]");

        const timeline = gsap.timeline();

        if (card) {
          timeline.fromTo(
            card,
            { autoAlpha: 0, y: 24, scale: 0.97, willChange: "transform,opacity" },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.55,
              ease: MOTION_EASES.pop,
              clearProps: "transform,opacity,willChange",
            },
          );
        }
        if (emblem) {
          timeline.fromTo(
            emblem,
            {
              autoAlpha: 0,
              y: 16,
              scale: 0.84,
              rotation: -3.5,
              transformOrigin: "50% 60%",
              willChange: "transform,opacity",
            },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              rotation: 0,
              duration: 0.62,
              ease: MOTION_EASES.pop,
              clearProps: "transform,opacity,willChange",
            },
            0.08,
          );
        }
        if (reveals.length) {
          timeline.fromTo(
            reveals,
            { autoAlpha: 0, y: 14, willChange: "transform,opacity" },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.42,
              stagger: 0.065,
              ease: MOTION_EASES.smooth,
              clearProps: "transform,opacity,willChange",
            },
            0.2,
          );
        }
        if (flourish) {
          timeline.to(
            flourish,
            { strokeDashoffset: 0, duration: 0.55, ease: "power2.out" },
            0.64,
          );
        }
        if (eyes.length) {
          gsap
            .timeline({ repeat: -1, repeatDelay: 3.6, delay: 1.15 })
            .to(eyes, { scaleY: 0.14, duration: 0.08, ease: "power2.in" })
            .to(eyes, { scaleY: 1, duration: 0.12, ease: "power2.out" });
        }
      }

      if (status === "open") {
        const scanline = select<SVGRectElement>("[data-qr-scanline]")[0];
        const corners = select<SVGGElement>("[data-qr-corner]")[0];
        const panels = select<HTMLElement>("[data-open-panel]");
        const steps = select<HTMLElement>("[data-open-step]");

        if (panels.length) {
          gsap.fromTo(
            panels,
            { autoAlpha: 0, y: 22, willChange: "transform,opacity" },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.1,
              ease: MOTION_EASES.pop,
              clearProps: "transform,opacity,willChange",
            },
          );
        }
        if (steps.length) {
          gsap.fromTo(
            steps,
            { autoAlpha: 0, y: 16, scale: 0.97, willChange: "transform,opacity" },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.44,
              stagger: 0.07,
              ease: MOTION_EASES.pop,
              delay: 0.14,
              clearProps: "transform,opacity,willChange",
            },
          );
        }
        if (scanline) {
          gsap.fromTo(
            scanline,
            { y: 0, opacity: 0.3 },
            {
              y: 206,
              opacity: 0.72,
              duration: 2.3,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
            },
          );
        }
        if (corners) {
          gsap.to(corners, {
            opacity: 0.6,
            duration: 1.4,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        }
      }

      if (status === "closed") {
        const seal = select<HTMLElement>("[data-screen-seal]")[0];
        const rows = select<HTMLElement>("[data-result-row]");
        const bars = select<SVGRectElement>("[data-result-bar]");

        if (seal) {
          gsap.fromTo(
            seal,
            { scale: 1.4, autoAlpha: 0, rotation: -12 },
            {
              scale: 1,
              autoAlpha: 1,
              rotation: -4,
              duration: 0.45,
              ease: MOTION_EASES.stamp,
            },
          );
        }
        if (rows.length) {
          gsap.fromTo(
            rows,
            { autoAlpha: 0, y: 12, willChange: "transform,opacity" },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.34,
              stagger: 0.03,
              ease: MOTION_EASES.smooth,
              clearProps: "transform,opacity,willChange",
            },
          );
        }
        if (bars.length) {
          bars.forEach((bar, idx) => {
            const targetWidth = `${bar.dataset.fillPercent || 0}%`;
            gsap.fromTo(
              bar,
              { attr: { width: "0%" } },
              {
                attr: { width: targetWidth },
                duration: 0.65,
                delay: 0.1 + idx * 0.025,
                ease: "power3.out",
              },
            );
          });
        }
      }

      markScreenReady();
    },
    { scope: rootRef, dependencies: [status, activeTab] },
  );

  const statusLabel =
    status === "open"
      ? "投票进行中"
      : status === "closed"
        ? "投票已结束"
        : status === "draft"
          ? "等待开始"
          : "同步中…";

  const dotTone: ScreenDotTone = status === "loading" ? "loading" : status;

  const title = screenState?.title || "江苏警官学院第八次学生代表大会";
  const subtitle = screenState?.subtitle || "学生会主席团及常任代表选举";
  const voteUrl = chooseDisplayVoteUrl(screenState?.voteUrls);
  const total = screenState?.codeCount || screenState?.expectedVoters || 160;
  const submitted = Math.max(0, Number(screenState?.submitted) || 0);
  const percent =
    total > 0 ? Math.min(100, Math.round((submitted / total) * 100)) : 0;

  const animatedSubmitted = useAnimatedNumber(submitted, 0);
  const validBallotsValue =
    activeTab === "first"
      ? (screenState?.validBallots ?? 0)
      : (screenState?.secondValidBallots ?? 0);
  const invalidBallotsValue =
    activeTab === "first"
      ? (screenState?.invalidBallots ?? 0)
      : (screenState?.secondInvalidBallots ?? 0);
  const animatedValid = useAnimatedNumber(validBallotsValue, 0);
  const animatedInvalid = useAnimatedNumber(invalidBallotsValue, 0);
  const animatedTurnout = useAnimatedNumber(
    Number(screenState?.turnout || 0),
    1,
  );

  const stepCards = [
    { index: "1", title: "扫码进入", detail: "输入一次性投票码" },
    { index: "2", title: "填写选票", detail: "并行完成两张选票" },
    { index: "3", title: "确认提交", detail: "提交后不可修改" },
  ] as const;

  const draftAssurances = [
    { id: "secret", label: "无记名投票", Icon: ShieldCheckIcon },
    { id: "single", label: "一人一票", Icon: BallotBoxIcon },
    { id: "instant", label: "即时计票", Icon: CheckCircleIcon },
  ] as const;

  return (
    <div
      ref={rootRef}
      data-screen-status={status}
      data-screen-phase="boot"
      className="relative flex min-h-[100dvh] flex-col overflow-x-clip bg-[#0B1933] text-[#FFFFFF]"
    >
      <BlueprintOrbitBgSvg theme="dark" />

      {/* Top Header */}
      <header className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/12 px-5 py-3.5 lg:px-10">
        <div className="flex min-w-0 items-center gap-3.5">
          <Link
            href="/"
            aria-label="返回苏警众选首页"
            className="shrink-0 rounded-[18px] no-underline transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93C5FD]"
          >
            <MascotPlaqueSvg className="h-12 w-12" />
          </Link>
          <div className="min-w-0">
            <p className="m-0 truncate text-[18px] leading-tight text-[#FFFFFF] sm:text-[22px]">
              {title}
            </p>
            <span className="block truncate text-[13px] text-[#DCE6FF]/80">
              {subtitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {screenState?.round ? (
            <span className="font-code rounded-full border border-white/22 bg-white/8 px-3.5 py-1.5 text-[13px] text-[#DCE6FF]">
              第 {screenState.round} 轮
            </span>
          ) : null}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[14px] text-[#FFFFFF]">
            <ScreenLiveDotSvg tone={dotTone} />
            <span>{statusLabel}</span>
          </div>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col justify-center px-5 py-5 lg:px-10 lg:py-6">
        {status === "loading" ? (
          <section
            aria-live="polite"
            className="relative mx-auto flex w-full max-w-[520px] flex-col items-center rounded-[30px] border-[2px] border-[#102448] bg-[#FFFFFF] px-8 py-14 text-center text-[#102448] shadow-[-7px_7px_0_#3152F4]"
          >
            <PanelCornerMarksSvg className="opacity-60" />
            <ScreenSpinnerSvg className="relative h-14 w-14" />
            <p className="relative mt-5 mb-0 text-[17px] text-[#102448]">
              正在同步会场实时状态…
            </p>
            <p className="relative mt-1.5 mb-0 text-[13px] text-[#526380]">
              请稍候，实时进度将自动呈现
            </p>
          </section>
        ) : null}

        {status === "draft" ? (
          <section
            data-draft-card=""
            className="relative mx-auto w-full max-w-[820px] overflow-hidden rounded-[34px] border-[2.5px] border-[#102448] bg-[#FFFFFF] px-6 py-10 text-center text-[#102448] shadow-[-8px_8px_0_#3152F4] sm:px-12 sm:py-12"
          >
            <PanelCornerMarksSvg className="opacity-70" />

            <div
              data-draft-emblem=""
              className="relative mx-auto flex w-fit justify-center"
            >
              <CeremonyEmblemSvg className="h-44 w-44 sm:h-48 sm:w-48" />
            </div>

            <div data-draft-reveal="" className="relative mt-5 flex justify-center">
              <span
                data-draft-stamp=""
                className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#102448] bg-[#3152F4] px-4 py-1.5 text-[13px] text-[#FFFFFF] shadow-[-3px_3px_0_#102448]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFFFFF]" />
                会前准备中
              </span>
            </div>

            <p
              data-draft-reveal=""
              className="relative mt-5 mb-0 text-[15px] text-[#526380] sm:text-[16px]"
            >
              {subtitle}
            </p>

            <h1
              data-draft-reveal=""
              className="relative mt-2 mb-0 text-[clamp(2.4rem,5.4vw,4.1rem)] leading-[1.1] font-normal text-[#102448]"
            >
              投票<span className="relative inline-block text-[#3152F4]">
                即将开始
                <HeadlineFlourishSvg className="pointer-events-none absolute -bottom-2 left-1/2 w-[92%] -translate-x-1/2" />
              </span>
            </h1>

            <p
              data-draft-reveal=""
              className="relative mt-7 mb-0 text-[15px] leading-relaxed text-[#526380] sm:text-[17px]"
            >
              请等待工作人员宣布投票开始后扫码进入
            </p>

            <ul
              data-draft-reveal=""
              className="relative mt-7 mb-0 flex list-none flex-wrap items-center justify-center gap-2.5 p-0"
            >
              {draftAssurances.map(({ id, label, Icon }) => (
                <li
                  key={id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,36,72,0.16)] bg-[#F5F7FB] px-3.5 py-2 text-[13px] text-[#102448]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#3152F4]" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {status === "open" ? (
          <section className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-6 lg:grid-cols-[400px_1fr] lg:gap-10">
            {/* Left: QR Panel with SVG Scanner Frame */}
            <div
              data-open-panel=""
              className="relative rounded-[28px] border-[2.5px] border-[#102448] bg-[#FFFFFF] p-6 text-center text-[#102448] shadow-[-7px_7px_0_#3152F4]"
            >
              <PanelCornerMarksSvg className="opacity-60" />
              <div className="relative inline-flex items-center gap-1.5 rounded-full border border-[#102448] bg-[#E9F0FF] px-3.5 py-1.5 text-[13px] text-[#102448] shadow-[-2px_2px_0_#102448]">
                <ShieldCheckIcon className="h-4 w-4 text-[#3152F4]" />
                无记名投票 · 一人一票
              </div>
              <div className="relative mx-auto mt-4 w-full max-w-[270px] rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] p-4">
                <QrScannerFrameSvg />
                <QrCodeCanvas
                  value={voteUrl}
                  className="relative z-10 block h-auto w-full"
                />
              </div>
              <h2 className="relative mt-4 mb-0 text-[21px] font-normal text-[#102448]">
                微信扫码填写选票
              </h2>
              <p className="relative mt-2 mb-0 text-[12px] text-[#526380]">
                或使用手机浏览器访问
              </p>
              <p className="font-code relative mt-1.5 mb-0 rounded-xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] px-3 py-2 text-[14px] break-all text-[#102448]">
                {voteUrl}
              </p>
              <div className="relative mt-3 inline-flex items-center gap-1.5 text-[13px] text-[#526380]">
                <ShieldCheckIcon className="h-4 w-4 text-[#3152F4]" />
                <span>匿名投票 · 无需安装</span>
              </div>
            </div>

            {/* Right: Instructions + Telemetry Progress Gauge */}
            <div className="flex flex-col gap-5">
              <div data-open-panel="">
                <h1 className="m-0 text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.12] font-normal text-[#FFFFFF]">
                  请使用微信{" "}
                  <span className="text-[#93C5FD]">扫描二维码投票</span>
                </h1>
                <p className="mt-2 mb-0 text-[16px] text-[#DCE6FF]/85 sm:text-[18px]">
                  扫码进入「苏警众选」主页后点击投票通道，每位代表限投一票，提交后不可修改。
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stepCards.map((step) => (
                  <div
                    key={step.index}
                    data-open-step=""
                    className="relative rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] p-4 text-[#102448] shadow-[-3px_3px_0_#3152F4]"
                  >
                    <span className="font-code inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#102448] bg-[#102448] text-[13px] text-[#FFFFFF]">
                      {step.index}
                    </span>
                    <div className="mt-3 text-[17px] text-[#102448]">
                      {step.title}
                    </div>
                    <p className="mt-1 mb-0 text-[13px] text-[#526380]">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div
                data-open-panel=""
                className="relative overflow-hidden rounded-[26px] border-[2.5px] border-[#102448] bg-[#FFFFFF] p-5 text-[#102448] shadow-[-6px_6px_0_#3152F4] sm:p-6"
              >
                <PanelCornerMarksSvg className="opacity-55" />
                <div className="relative flex items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] px-2.5 py-1 text-[12px] text-[#526380]">
                      实时投票进度（期间不显示候选人得票）
                    </span>
                    <div className="font-code mt-2 flex items-baseline gap-2">
                      <strong className="text-[42px] leading-none font-normal text-[#102448] sm:text-[52px]">
                        {animatedSubmitted}
                      </strong>
                      <span className="text-[18px] text-[#526380]">
                        / {total} 人已投票
                      </span>
                    </div>
                  </div>

                  <ProgressGaugeSvg percent={percent} />
                </div>

                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-valuetext={`已投票 ${submitted} / ${total}`}
                  className="relative mt-4 h-4 overflow-hidden rounded-full border-[1.5px] border-[#102448] bg-[#DCE6FF]"
                >
                  <div
                    className="h-full w-full origin-left bg-[#3152F4] transition-transform duration-500"
                    style={{ transform: `scaleX(${percent / 100})` }}
                  />
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {status === "closed" && screenState ? (
          <section className="mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div data-screen-seal="">
                  <OfficialSealStampSvg
                    label="计票封存"
                    className="h-14 w-14 shrink-0"
                  />
                </div>
                <h1 className="m-0 text-[24px] font-normal text-[#FFFFFF] sm:text-[28px]">
                  投票已结束{" "}
                  <span className="text-[#93C5FD]">· 最终计票结果</span>
                </h1>
              </div>

              <div
                role="tablist"
                aria-label="选票结果切换"
                className="inline-flex rounded-full border-[1.5px] border-white/25 bg-white/8 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "first"}
                  onClick={() => setActiveTab("first")}
                  className={`min-h-10 cursor-pointer rounded-full px-5 py-1.5 text-[14px] transition-colors ${
                    activeTab === "first"
                      ? "bg-[#FFFFFF] text-[#102448] shadow-[-2px_2px_0_#3152F4]"
                      : "text-[#DCE6FF] hover:text-[#FFFFFF]"
                  }`}
                >
                  主席团选票
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "second"}
                  onClick={() => setActiveTab("second")}
                  className={`min-h-10 cursor-pointer rounded-full px-5 py-1.5 text-[14px] transition-colors ${
                    activeTab === "second"
                      ? "bg-[#FFFFFF] text-[#102448] shadow-[-2px_2px_0_#3152F4]"
                      : "text-[#DCE6FF] hover:text-[#FFFFFF]"
                  }`}
                >
                  常任代表选票
                </button>
              </div>
            </div>

            {/* KPI Row: crisp paper tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border-[2px] border-[#102448] bg-[#FFFFFF] px-4 py-3 text-[#102448] shadow-[-4px_4px_0_#3152F4]">
                <div className="text-[12px] text-[#526380]">已投票代表</div>
                <div className="font-code mt-0.5 text-[24px] text-[#102448]">
                  {animatedSubmitted}
                  <span className="ml-1 text-[13px] text-[#526380]">人</span>
                </div>
              </div>
              <div className="rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] px-4 py-3 text-[#102448] shadow-[-4px_4px_0_#2764B5]">
                <div className="text-[12px] text-[#526380]">有效票</div>
                <div className="font-code mt-0.5 text-[24px] text-[#102448]">
                  {animatedValid}
                  <span className="ml-1 text-[13px] text-[#526380]">张</span>
                </div>
              </div>
              <div className="rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] px-4 py-3 text-[#102448] shadow-[-4px_4px_0_#2764B5]">
                <div className="text-[12px] text-[#526380]">无效票</div>
                <div className="font-code mt-0.5 text-[24px] text-[#102448]">
                  {animatedInvalid}
                  <span className="ml-1 text-[13px] text-[#526380]">张</span>
                </div>
              </div>
              <div className="rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] px-4 py-3 text-[#102448] shadow-[-4px_4px_0_#2764B5]">
                <div className="text-[12px] text-[#526380]">投票率</div>
                <div className="font-code mt-0.5 text-[24px] text-[#102448]">
                  {animatedTurnout}
                  <span className="ml-1 text-[13px] text-[#526380]">%</span>
                </div>
              </div>
            </div>

            {/* Results Grid */}
            <div className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_320px]">
              <section className="relative rounded-[28px] border-[2px] border-[#102448] bg-[#FFFFFF] p-4 text-[#102448] shadow-[-6px_6px_0_#3152F4] sm:p-5">
                <PanelCornerMarksSvg className="opacity-55" />
                <div className="relative mb-3 flex items-center justify-between gap-2 border-b border-[rgba(16,36,72,0.12)] pb-2.5">
                  <h2 className="m-0 text-[18px] font-normal text-[#102448]">
                    {activeTab === "first"
                      ? "主席团候选人计票结果"
                      : "常任代表候选人计票结果"}
                  </h2>
                  <span className="text-[12px] text-[#526380]">
                    按同意票统计
                  </span>
                </div>

                <div className="relative">
                  {activeTab === "first" ? (
                    <FirstResultRows results={screenState.results || []} />
                  ) : (
                    <SecondResultGrid results={screenState.secondResults || []} />
                  )}
                </div>
              </section>

              <WriteInCard
                writeIns={
                  activeTab === "first"
                    ? screenState.writeIns || []
                    : screenState.secondWriteIns || []
                }
                compact={activeTab === "second"}
              />
            </div>
          </section>
        ) : null}
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/12 px-5 py-2.5 text-[13px] text-[#DCE6FF]/80 lg:px-10">
        <span className="truncate">
          {title} · {subtitle}
        </span>
        <span>无记名投票</span>
        <span className="font-code">{clockText}</span>
      </footer>

      {connectionIssue ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#FBBF24] bg-[#0B1933]/95 px-4 py-2 text-[13px] text-[#FDE68A] shadow-lg"
        >
          <AlertTriangleIcon className="h-4 w-4 shrink-0" />
          <span>{connectionIssue}</span>
        </div>
      ) : null}
    </div>
  );
}
