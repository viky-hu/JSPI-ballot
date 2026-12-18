"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  MOTION_EASES,
  ensureMotionEases,
  prefersReducedMotion,
  usePointerEyes,
} from "@/lib/motion";
import {
  PREFILL_SESSION_KEY,
  VotingApiError,
  generateSubmissionId,
  requestVotingJson,
} from "@/lib/voting-client";
import type {
  BallotConfig,
  PublicState,
  VoteSubmitResponse,
} from "@/lib/voting-types";
import { MascotBadgeSvg } from "@/components/svg/BallotGlyphs";
import { RefreshIcon, ShieldCheckIcon } from "@/components/svg/UiIcons";
import {
  AnimatedStepRailSvg,
  BallotBoxHeroSvg,
  BlueprintOrbitBgSvg,
  OfficialSealStampSvg,
} from "@/components/svg/VotingMotionArt";
import { CodeGateCard } from "./CodeGateCard";
import { InstructionsStep } from "./InstructionsStep";
import {
  BallotFormStep,
  type ValidatedBallotSubmission,
} from "./BallotFormStep";
import { ConfirmBallotModal } from "./ConfirmBallotModal";

gsap.registerPlugin(useGSAP);

type VoterStep =
  | "loading"
  | "closed"
  | "gate"
  | "instructions"
  | "ballot"
  | "success";

interface PrefillPayload {
  code?: string;
  ballot?: BallotConfig;
}

const STEP_ORDER: { key: VoterStep[]; label: string }[] = [
  { key: ["gate"], label: "票码核验" },
  { key: ["instructions"], label: "投票说明" },
  { key: ["ballot"], label: "填写选票" },
  { key: ["success"], label: "提交完成" },
];

export function VoterExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stepHostRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [step, setStep] = useState<VoterStep>("loading");
  const [publicState, setPublicState] = useState<PublicState | null>(null);
  const [ballotConfig, setBallotConfig] = useState<BallotConfig | null>(null);
  const [currentCode, setCurrentCode] = useState("");
  const [submissionId, setSubmissionId] = useState("");
  const [closedInfo, setClosedInfo] = useState({
    title: "投票尚未开始",
    message: "请等待工作人员宣布投票开始。",
  });
  const [gateError, setGateError] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingSubmit, setPendingSubmit] =
    useState<ValidatedBallotSubmission | null>(null);
  const [submitting, setSubmitting] = useState(false);

  usePointerEyes(rootRef);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadPublicState = useCallback(async () => {
    setStep("loading");
    try {
      const state = await requestVotingJson<PublicState>("/api/public");
      setPublicState(state);
      if (state.status === "open") {
        setStep("gate");
      } else if (state.status === "closed") {
        setClosedInfo({
          title: "投票已经结束",
          message: "本次投票已结束，感谢您的参与。",
        });
        setStep("closed");
      } else {
        setClosedInfo({
          title: "投票尚未开始",
          message: "请等待工作人员宣布投票开始。",
        });
        setStep("closed");
      }
    } catch (error) {
      setClosedInfo({
        title: "暂时无法连接投票服务",
        message:
          error instanceof Error ? error.message : "请检查网络后刷新重试。",
      });
      setStep("closed");
    }
  }, []);

  useEffect(() => {
    const bootTimer = window.setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem(PREFILL_SESSION_KEY);
        if (raw) {
          window.sessionStorage.removeItem(PREFILL_SESSION_KEY);
          const parsed = JSON.parse(raw) as PrefillPayload;
          if (parsed.code && parsed.ballot) {
            setCurrentCode(parsed.code);
            setBallotConfig(parsed.ballot);
            setSubmissionId(generateSubmissionId());
            setStep("instructions");
            return;
          }
        }
      } catch {
        // 忽略无效会话缓存
      }
      void loadPublicState();
    }, 0);
    return () => window.clearTimeout(bootTimer);
  }, [loadPublicState]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (step === "ballot" && ballotConfig) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [step, ballotConfig]);

  useGSAP(
    () => {
      ensureMotionEases();
      const host = stepHostRef.current;
      if (!host) return;
      if (prefersReducedMotion()) {
        gsap.set(host, { autoAlpha: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        host,
        { autoAlpha: 0, y: 16, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.36,
          ease: MOTION_EASES.smooth,
          clearProps: "transform,willChange",
        },
      );

      if (step === "success" && successRef.current) {
        const select = gsap.utils.selector(successRef.current);
        const slip = select<SVGGElement>("[data-ballot-slip]")[0];
        const seal = select<HTMLElement>("[data-success-seal]")[0];
        const sparks = select<SVGPathElement>("[data-spark]");
        const sealRing = select<SVGGElement>("[data-seal-ring]")[0];

        const tl = gsap.timeline();
        if (slip) {
          tl.fromTo(
            slip,
            { y: -12 },
            { y: 28, duration: 0.48, ease: "power2.inOut" },
            0.05,
          );
        }
        if (sparks.length) {
          tl.fromTo(
            sparks,
            { strokeDashoffset: 18 },
            { strokeDashoffset: 0, duration: 0.35, stagger: 0.04, ease: "power2.out" },
            0.35,
          );
        }
        if (seal) {
          tl.fromTo(
            seal,
            { scale: 1.5, autoAlpha: 0, rotation: -16 },
            {
              scale: 1,
              autoAlpha: 1,
              rotation: -6,
              duration: 0.48,
              ease: MOTION_EASES.stamp,
            },
            0.32,
          );
        }
        if (sealRing) {
          gsap.to(sealRing, {
            rotation: 360,
            duration: 28,
            repeat: -1,
            ease: "none",
          });
        }
      }
    },
    { scope: rootRef, dependencies: [step] },
  );

  function handleCodeVerified(code: string, ballot: BallotConfig) {
    setGateError("");
    setCurrentCode(code);
    setBallotConfig(ballot);
    setSubmissionId(generateSubmissionId());
    setStep("instructions");
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }

  async function handleConfirmSubmit() {
    if (submitting || !pendingSubmit || !currentCode || !submissionId) return;
    setSubmitting(true);
    try {
      await requestVotingJson<VoteSubmitResponse>("/api/vote/submit", {
        method: "POST",
        body: JSON.stringify({
          code: currentCode,
          submissionId,
          votes: pendingSubmit.firstVotes,
          writeIns: pendingSubmit.firstWriteIns,
          secondVotes: pendingSubmit.secondVotes,
          secondWriteIns: pendingSubmit.secondWriteIns,
        }),
      });
      setPendingSubmit(null);
      setCurrentCode("");
      setSubmissionId("");
      setBallotConfig(null);
      setStep("success");
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } catch (error) {
      const code = error instanceof VotingApiError ? error.code : "";
      const message =
        error instanceof Error ? error.message : "提交失败，请重试";
      setPendingSubmit(null);
      if (
        [
          "CODE_USED",
          "INVALID_CODE",
          "CLOSED",
          "NOT_OPEN",
          "TOO_MANY_ATTEMPTS",
        ].includes(code)
      ) {
        if (code === "CLOSED") {
          setClosedInfo({
            title: "投票已经结束",
            message: "本次投票通道已关闭，请联系现场工作人员。",
          });
          setStep("closed");
        } else if (code === "NOT_OPEN") {
          setClosedInfo({
            title: "投票尚未开始",
            message: "请等待工作人员宣布开始。",
          });
          setStep("closed");
        } else {
          setGateError(message || "投票码无法使用，请联系工作人员");
          setCurrentCode("");
          setStep("gate");
        }
      } else {
        showToast(message || "提交失败，选票尚未记录，请重试");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const headerTitle =
    ballotConfig?.title ||
    publicState?.title ||
    "江苏警官学院第八次学生代表大会";
  const headerSubtitle =
    ballotConfig?.subtitle ||
    publicState?.subtitle ||
    "学生会主席团及常任代表选举";

  const activeStepIndex = STEP_ORDER.findIndex((item) =>
    item.key.includes(step),
  );

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[100dvh] flex-col bg-[#F5F7FB] text-[#102448]"
    >
      <BlueprintOrbitBgSvg theme="light" />

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[rgba(16,36,72,0.14)] bg-[#F5F7FB]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="pill-tactile flex h-11 shrink-0 items-center gap-2 bg-[#FFFFFF] px-3 text-[#102448] no-underline"
              aria-label="返回苏警众选首页"
            >
              <MascotBadgeSvg className="h-6 w-5 shrink-0" />
              <span className="text-[14px]">苏警众选</span>
            </Link>
            <div className="min-w-0">
              <p className="m-0 truncate text-[15px] text-[#102448] sm:text-[16px]">
                {headerTitle}
              </p>
              <span className="block truncate text-[12px] text-[#526380]">
                {headerSubtitle}
              </span>
            </div>
          </div>

          {activeStepIndex >= 0 ? (
            <AnimatedStepRailSvg
              currentIndex={activeStepIndex}
              labels={STEP_ORDER.map((item) => item.label)}
              className="hidden w-[300px] md:block"
            />
          ) : null}
        </div>
        {activeStepIndex >= 0 ? (
          <div className="border-t border-[rgba(16,36,72,0.08)] px-4 py-2 md:hidden">
            <AnimatedStepRailSvg
              currentIndex={activeStepIndex}
              labels={STEP_ORDER.map((item) => item.label)}
              className="mx-auto max-w-[360px]"
            />
          </div>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 sm:py-9">
        <div ref={stepHostRef}>
          {step === "loading" ? (
            <section
              aria-live="polite"
              className="card-tactile mx-auto flex max-w-[440px] flex-col items-center gap-4 p-8 text-center"
            >
              <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-[#DCE6FF] border-t-[#3152F4]" />
              <p className="m-0 text-[16px] text-[#526380]">
                正在连接投票服务…
              </p>
            </section>
          ) : null}

          {step === "closed" ? (
            <section className="card-tactile mx-auto max-w-[460px] p-7 text-center sm:p-9">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#102448] bg-[#DCE6FF] text-[#102448]">
                <ShieldCheckIcon className="h-7 w-7 text-[#3152F4]" />
              </div>
              <h1 className="mt-4 mb-0 text-[24px] font-normal text-[#102448]">
                {closedInfo.title}
              </h1>
              <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[#526380]">
                {closedInfo.message}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadPublicState()}
                  className="pill-tactile--blue-shadow flex min-h-11 cursor-pointer items-center gap-2 bg-[#102448] px-5 py-2.5 text-[15px] text-[#FFFFFF]"
                >
                  <RefreshIcon className="h-4 w-4" />
                  <span>刷新状态</span>
                </button>
                <Link
                  href="/"
                  className="pill-tactile flex min-h-11 items-center bg-[#FFFFFF] px-5 py-2.5 text-[15px] text-[#102448] no-underline"
                >
                  返回首页
                </Link>
              </div>
            </section>
          ) : null}

          {step === "gate" ? (
            <CodeGateCard
              initialError={gateError}
              onVerified={handleCodeVerified}
            />
          ) : null}

          {step === "instructions" && ballotConfig ? (
            <InstructionsStep
              ballot={ballotConfig}
              onStart={() => {
                setStep("ballot");
                window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
              }}
            />
          ) : null}

          {step === "ballot" && ballotConfig ? (
            <BallotFormStep
              ballot={ballotConfig}
              submitting={submitting}
              onBackToInstructions={() => {
                setStep("instructions");
                window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
              }}
              onToast={showToast}
              onValidatedSubmit={(validated) => setPendingSubmit(validated)}
            />
          ) : null}

          {step === "success" ? (
            <section
              ref={successRef}
              className="card-tactile relative mx-auto max-w-[480px] p-7 text-center sm:p-9"
            >
              <div
                data-success-seal=""
                className="mx-auto mb-2 flex items-center justify-center gap-3"
              >
                <BallotBoxHeroSvg
                  mode="success"
                  className="h-32 w-40 shrink-0"
                />
                <OfficialSealStampSvg
                  label="匿名封存"
                  className="h-24 w-24 shrink-0"
                />
              </div>
              <h1 className="mt-3 mb-0 text-[27px] font-normal text-[#102448]">
                投票已完成
              </h1>
              <p className="mt-2 mb-0 text-[16px] text-[#526380]">
                您的两张选票已匿名投入票箱，一次性投票码已自动失效。
              </p>
              <p className="mt-2 mb-0 text-[14px] text-[#526380]">
                您可以关闭当前页面，或返回平台首页。
              </p>
              <div className="mt-6 flex justify-center">
                <Link
                  href="/"
                  className="pill-tactile flex min-h-11 items-center bg-[#FFFFFF] px-6 py-2.5 text-[15px] text-[#102448] no-underline"
                >
                  返回苏警众选首页
                </Link>
              </div>
            </section>
          ) : null}
        </div>
      </main>

      {step !== "ballot" ? (
        <footer className="relative z-10 border-t border-[rgba(16,36,72,0.1)] px-4 py-4 text-center text-[13px] text-[#526380]">
          无记名投票 · 匿名计票
        </footer>
      ) : null}

      <ConfirmBallotModal
        open={Boolean(pendingSubmit)}
        firstTitle={ballotConfig?.ballotTitle || "学生会主席团成员选票"}
        secondTitle={
          ballotConfig?.secondBallot.ballotTitle || "学代会常任代表选票"
        }
        firstSummary={pendingSubmit?.firstSummary ?? null}
        secondSummary={pendingSubmit?.secondSummary ?? null}
        submitting={submitting}
        onCancel={() => setPendingSubmit(null)}
        onConfirm={() => void handleConfirmSubmit()}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[max(84px,calc(76px+env(safe-area-inset-bottom)))] left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl border-[1.5px] border-[#102448] bg-[#102448] px-4 py-3 text-center text-[14px] text-[#FFFFFF] shadow-[-4px_4px_0_#3152F4]"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
