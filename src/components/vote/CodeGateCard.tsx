"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { shakeElement } from "@/lib/motion";
import {
  CODE_PATTERN,
  cleanVoteCode,
  formatVoteCode,
  requestVotingJson,
} from "@/lib/voting-client";
import type { BallotConfig, VoteCheckResponse } from "@/lib/voting-types";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/svg/UiIcons";
import { BallotBoxHeroSvg } from "@/components/svg/VotingMotionArt";

interface CodeGateCardProps {
  initialError?: string;
  onVerified: (code: string, ballot: BallotConfig) => void;
}

function SegmentedCodeStrip({ clean }: { clean: string }) {
  const chars = clean.slice(0, 10).split("");
  const renderBlock = (offset: number) => (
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
      {renderBlock(0)}
      <span className="font-code text-[12px] text-[#526380]">—</span>
      {renderBlock(5)}
    </div>
  );
}

export function CodeGateCard({
  initialError = "",
  onVerified,
}: CodeGateCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputWrapRef = useRef<HTMLDivElement>(null);
  const [codeValue, setCodeValue] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const errorText = localError !== null ? localError : initialError;

  useEffect(() => {
    if (initialError) shakeElement(inputWrapRef.current);
  }, [initialError]);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, []);

  const cleaned = cleanVoteCode(codeValue);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (cleaned.length !== 10) {
      setLocalError("请输入完整的 10 位投票码");
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      return;
    }
    if (!CODE_PATTERN.test(cleaned)) {
      setLocalError("投票码中含有无效字符，请核对票面后重新输入");
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setLocalError("");
    try {
      const result = await requestVotingJson<VoteCheckResponse>(
        "/api/vote/check",
        {
          method: "POST",
          body: JSON.stringify({ code: cleaned }),
        },
      );
      onVerified(cleaned, result.ballot);
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "验证失败，请核对后重试",
      );
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      inputRef.current?.select();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card-tactile mx-auto w-full max-w-[490px] p-6 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <BallotBoxHeroSvg
          mode="typing"
          progress={cleaned.length / 10}
          className="h-28 w-36"
        />
        <h1 className="mt-1 mb-0 text-[25px] leading-tight font-normal text-[#102448]">
          请输入投票码
        </h1>
        <p className="mt-1 mb-0 text-[14px] text-[#526380]">
          投票码由工作人员发放，限用一次。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5" noValidate>
        <label
          htmlFor="voter-code-input"
          className="block text-[14px] text-[#102448]"
        >
          一次性投票码
        </label>
        <div ref={inputWrapRef}>
          <input
            ref={inputRef}
            id="voter-code-input"
            name="code"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={16}
            enterKeyHint="go"
            placeholder="XXXXX-XXXXX"
            value={codeValue}
            aria-invalid={Boolean(errorText)}
            onChange={(event) => {
              setCodeValue(event.target.value);
              if (errorText) setLocalError("");
            }}
            onBlur={() => {
              if (cleaned.length === 10) {
                setCodeValue(formatVoteCode(cleaned));
              }
            }}
            className="font-code mt-2 h-14 w-full rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] px-4 text-center text-[22px] tracking-[0.16em] text-[#102448] uppercase placeholder:text-[16px] placeholder:tracking-[0.1em] placeholder:text-[#526380]/55 focus:border-[#3152F4] focus:bg-[#FFFFFF] focus:outline-none"
          />
          <SegmentedCodeStrip clean={cleaned} />
        </div>

        <p className="mt-2.5 mb-0 text-[13px] text-[#526380]">
          不区分大小写，可省略短横线
        </p>

        {errorText ? (
          <p
            role="alert"
            className="mt-3 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2.5 text-[14px] text-[#B91C1C]"
          >
            {errorText}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="pill-tactile--blue-shadow mt-5 flex min-h-13 w-full cursor-pointer items-center justify-center gap-2 bg-[#102448] px-6 py-3.5 text-[16px] text-[#FFFFFF] disabled:opacity-60"
        >
          <span>{submitting ? "正在验证…" : "进入说明"}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] px-3.5 py-2.5 text-[13px] text-[#526380]">
        <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#3152F4]" />
        <span>选票匿名记录，不保存投票码与任何身份信息</span>
      </div>
    </section>
  );
}
