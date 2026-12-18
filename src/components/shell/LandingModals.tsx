"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { shakeElement, useModalMotion } from "@/lib/motion";
import {
  CODE_PATTERN,
  PREFILL_SESSION_KEY,
  cleanVoteCode,
  formatVoteCode,
  requestVotingJson,
} from "@/lib/voting-client";
import type { PublicState, VoteCheckResponse } from "@/lib/voting-types";
import {
  ArrowRightIcon,
  BallotBoxIcon,
  CloseIcon,
  KeyCodeIcon,
  RefreshIcon,
  ShieldCheckIcon,
} from "@/components/svg/UiIcons";
import { BallotBoxHeroSvg } from "@/components/svg/VotingMotionArt";

interface QuickCodeModalProps {
  open: boolean;
  publicState: PublicState | null;
  backendOffline: boolean;
  onRefreshStatus: () => Promise<void>;
  onClose: () => void;
}

function CodeSlotStrip({ clean }: { clean: string }) {
  const chars = clean.slice(0, 10).split("");
  const renderHalf = (offset: number) => (
    <div className="grid grid-cols-5 gap-1">
      {Array.from({ length: 5 }).map((_, idx) => {
        const ch = chars[offset + idx] || "";
        return (
          <span
            key={offset + idx}
            className={`font-code flex h-8 items-center justify-center rounded-lg border text-[13px] transition-all duration-150 ${
              ch
                ? "scale-100 border-[#102448] bg-[#DCE6FF] text-[#102448]"
                : "scale-95 border-[rgba(16,36,72,0.16)] bg-[#F5F7FB] text-[#526380]/40"
            }`}
          >
            {ch || "•"}
          </span>
        );
      })}
    </div>
  );

  return (
    <div
      aria-hidden="true"
      className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5"
    >
      {renderHalf(0)}
      <span className="font-code text-[12px] text-[#526380]">—</span>
      {renderHalf(5)}
    </div>
  );
}

export function QuickCodeModal(props: QuickCodeModalProps) {
  if (!props.open) return null;
  return <QuickCodeModalContent {...props} />;
}

function QuickCodeModalContent({
  open,
  publicState,
  backendOffline,
  onRefreshStatus,
  onClose,
}: QuickCodeModalProps) {
  const router = useRouter();
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const inputWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [codeValue, setCodeValue] = useState("");
  const [errorText, setErrorText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (publicState?.status === "open") {
        inputRef.current?.focus();
      }
    }, 90);
    return () => window.clearTimeout(timer);
  }, [publicState?.status]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const isOpen = publicState?.status === "open";
  const cleaned = cleanVoteCode(codeValue);
  const statusLabel = backendOffline
    ? "投票服务暂未连接"
    : publicState?.status === "open"
      ? "投票进行中"
      : publicState?.status === "closed"
        ? "投票已结束"
        : "等待工作人员开始";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting || !isOpen) return;
    if (cleaned.length !== 10) {
      setErrorText("请输入完整的 10 位投票码");
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      return;
    }
    if (!CODE_PATTERN.test(cleaned)) {
      setErrorText("投票码中含有无效字符，请核对票面后重新输入");
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setErrorText("");
    try {
      const result = await requestVotingJson<VoteCheckResponse>(
        "/api/vote/check",
        {
          method: "POST",
          body: JSON.stringify({ code: cleaned }),
        },
      );
      window.sessionStorage.setItem(
        PREFILL_SESSION_KEY,
        JSON.stringify({ code: cleaned, ballot: result.ballot }),
      );
      onClose();
      router.push("/vote");
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "验证失败，请核对后重试",
      );
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      inputRef.current?.select();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await onRefreshStatus();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-code-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1933]/55 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className="card-tactile relative w-full max-w-[460px] p-5 sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭窗口"
          className="absolute top-4 right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(16,36,72,0.16)] bg-[#F5F7FB] text-[#102448] transition-colors hover:bg-[#DCE6FF]"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#102448] bg-[#DCE6FF] text-[#102448]">
            <KeyCodeIcon className="h-5 w-5 text-[#3152F4]" />
          </div>
          <div>
            <h2
              id="quick-code-title"
              className="m-0 text-[21px] leading-tight font-normal text-[#102448]"
            >
              输入一次性投票码
            </h2>
            <p className="mt-0.5 text-[13px] text-[#526380]">
              当前场次状态：{statusLabel}
            </p>
          </div>
        </div>

        {isOpen ? (
          <form onSubmit={handleSubmit} className="mt-4" noValidate>
            <div className="mb-3 flex justify-center">
              <BallotBoxHeroSvg
                mode="typing"
                progress={cleaned.length / 10}
                className="h-24 w-32"
              />
            </div>

            <label
              htmlFor="quick-code-input"
              className="block text-[14px] text-[#102448]"
            >
              票面 10 位投票码（不区分大小写，可省略短横线）
            </label>
            <div ref={inputWrapRef}>
              <input
                ref={inputRef}
                id="quick-code-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                maxLength={16}
                placeholder="例如：2A3B4-C5D6E"
                value={codeValue}
                onChange={(event) => {
                  setCodeValue(event.target.value);
                  if (errorText) setErrorText("");
                }}
                onBlur={() => {
                  if (cleaned.length === 10) setCodeValue(formatVoteCode(cleaned));
                }}
                className="font-code mt-2 h-13 w-full rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] px-4 text-center text-[20px] tracking-[0.14em] text-[#102448] uppercase placeholder:text-[15px] placeholder:tracking-normal placeholder:text-[#526380]/60 focus:border-[#3152F4] focus:bg-[#FFFFFF] focus:outline-none"
              />
              <CodeSlotStrip clean={cleaned} />
            </div>

            {errorText ? (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2 text-[13px] text-[#B91C1C]"
              >
                {errorText}
              </p>
            ) : null}

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="pill-tactile--blue-shadow flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 bg-[#102448] px-5 py-3 text-[16px] text-[#FFFFFF] disabled:opacity-60"
              >
                <span>{submitting ? "正在验证…" : "核验并进入选票"}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] p-4">
            <p className="m-0 text-[15px] leading-relaxed text-[#102448]">
              {backendOffline
                ? "暂未连接到投票服务，请确认现场服务端已启动后再试。"
                : publicState?.status === "closed"
                  ? "本场投票已结束并封存计票结果，不再接收新选票。"
                  : "当前处于会前准备阶段，请等待工作人员宣布投票开始后刷新。"}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="pill-tactile flex min-h-11 cursor-pointer items-center justify-center gap-2 bg-[#FFFFFF] px-4 py-2 text-[14px] text-[#102448]"
              >
                <RefreshIcon className="h-4 w-4 text-[#3152F4]" />
                <span>{refreshing ? "刷新中…" : "刷新状态"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push("/vote");
                }}
                className="pill-tactile flex min-h-11 cursor-pointer items-center justify-center gap-2 bg-[#DCE6FF] px-4 py-2 text-[14px] text-[#102448]"
              >
                <BallotBoxIcon className="h-4 w-4 text-[#3152F4]" />
                <span>前往投票通道</span>
              </button>
            </div>
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-[13px] text-[#526380]">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#3152F4]" />
          <span>无记名投票，选票与票码摘要分离保存，不记录个人身份</span>
        </p>
      </div>
    </div>
  );
}

interface GuideModalProps {
  open: boolean;
  publicState: PublicState | null;
  onClose: () => void;
  onGoVote: () => void;
}

export function GuideModal({
  open,
  publicState,
  onClose,
  onGoVote,
}: GuideModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1933]/55 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className="card-tactile relative max-h-[86dvh] w-full max-w-[540px] overflow-y-auto p-5 sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭投票说明"
          className="absolute top-4 right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(16,36,72,0.16)] bg-[#F5F7FB] text-[#102448] transition-colors hover:bg-[#DCE6FF]"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        <h2
          id="guide-modal-title"
          className="m-0 pr-12 text-[22px] font-normal text-[#102448]"
        >
          {publicState?.title || "江苏警官学院第八次学生代表大会"}
        </h2>
        <p className="mt-1 text-[14px] text-[#526380]">
          {publicState?.subtitle || "学生会主席团及常任代表选举"} · 投票规则说明
        </p>

        <div className="mt-5 space-y-3.5 text-[14px] leading-relaxed text-[#102448]">
          <div className="rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] p-4">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[15px] font-normal text-[#102448]">
                一、学生会主席团成员选票
              </strong>
              <span className="rounded-full bg-[#DCE6FF] px-2.5 py-0.5 text-[12px] text-[#102448]">
                最多同意 5 名
              </span>
            </div>
            <p className="mt-2 mb-0 text-[#526380]">
              共 7 名候选人、应选 5 名，支持另选他人；对每位候选人选择「同意」「不同意」或「弃权」，含另选人在内同意人数不得超过 5 名。
            </p>
          </div>

          <div className="rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] p-4">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[15px] font-normal text-[#102448]">
                二、学代会常任代表选票
              </strong>
              <span className="rounded-full bg-[#DCE6FF] px-2.5 py-0.5 text-[12px] text-[#102448]">
                最多同意 10 名
              </span>
            </div>
            <p className="mt-2 mb-0 text-[#526380]">
              共 20 名候选人、来自 10 个选举单位、应选 10 名；每个选举单位最多同意 1 名，支持另选他人，含另选人在内总同意人数不得超过 10 名。
            </p>
          </div>

          <div className="rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#E9F0FF]/65 p-4 text-[13px] text-[#102448]">
            代表使用现场随机发放的 10 位一次性投票码登录并统一提交两张选票；提交后投票码立即失效且无法修改，全程不记录任何身份信息。
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="pill-tactile min-h-11 cursor-pointer bg-[#FFFFFF] px-5 py-2 text-[14px] text-[#102448]"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={onGoVote}
            className="pill-tactile--blue-shadow flex min-h-11 cursor-pointer items-center gap-2 bg-[#102448] px-5 py-2 text-[14px] text-[#FFFFFF]"
          >
            <BallotBoxIcon className="h-4 w-4" />
            <span>前往投票通道</span>
          </button>
        </div>
      </div>
    </div>
  );
}
