"use client";

import { useEffect, useRef } from "react";
import { useModalMotion } from "@/lib/motion";
import { OfficialSealStampSvg } from "@/components/svg/VotingMotionArt";

export interface ValidatedContestSummary {
  agreeNames: string[];
  disagreeCount: number;
  abstainCount: number;
}

interface ConfirmBallotModalProps {
  open: boolean;
  firstTitle: string;
  secondTitle: string;
  firstSummary: ValidatedContestSummary | null;
  secondSummary: ValidatedContestSummary | null;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function ContestConfirmBlock({
  title,
  summary,
}: {
  title: string;
  summary: ValidatedContestSummary;
}) {
  return (
    <div className="border border-ink/14 bg-surface p-4">
      <div className="text-[15px] text-ink">{title}</div>
      <dl className="mt-2.5 mb-0 space-y-1.5 text-[14px]">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">同意</dt>
          <dd className="m-0 text-brand">{summary.agreeNames.length} 人</dd>
        </div>
        <div className="flex flex-col gap-1 border-t border-ink/8 pt-1.5">
          <dt className="text-muted">同意名单</dt>
          <dd className="m-0 leading-relaxed text-ink">
            {summary.agreeNames.length ? summary.agreeNames.join("、") : "无"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-ink/8 pt-1.5">
          <dt className="text-muted">不同意 / 弃权</dt>
          <dd className="m-0 text-ink">
            {summary.disagreeCount} 人 / {summary.abstainCount} 人
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function ConfirmBallotModal({
  open,
  firstTitle,
  secondTitle,
  firstSummary,
  secondSummary,
  submitting,
  onCancel,
  onConfirm,
}: ConfirmBallotModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    if (!open || submitting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onCancel]);

  if (!open || !firstSummary || !secondSummary) return null;

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-ballot-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (!submitting && event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        ref={cardRef}
        className="card-tactile max-h-[88dvh] w-full max-w-[520px] overflow-y-auto p-5 sm:p-7"
      >
        <div className="flex items-center gap-3.5">
          <OfficialSealStampSvg
            label="提交核对"
            className="h-14 w-14 shrink-0"
          />
          <div>
            <h2
              id="confirm-ballot-title"
              className="m-0 text-[21px] leading-tight font-normal text-ink"
            >
              确认提交选票？
            </h2>
            <p className="mt-0.5 mb-0 text-[13px] text-muted">
              提交后不可修改，一次性投票码将立即失效。
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <ContestConfirmBlock title={`一、${firstTitle}`} summary={firstSummary} />
          <ContestConfirmBlock title={`二、${secondTitle}`} summary={secondSummary} />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="button-raised min-h-12 cursor-pointer bg-paper px-5 py-2.5 text-[15px] text-ink disabled:opacity-60"
          >
            返回检查
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="button-raised--primary min-h-12 cursor-pointer px-6 py-2.5 text-[15px] disabled:opacity-60"
          >
            {submitting ? "正在提交…" : "确认提交"}
          </button>
        </div>
      </div>
    </div>
  );
}
