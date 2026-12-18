"use client";

import { useEffect, useRef, useState } from "react";
import { shakeElement, useModalMotion } from "@/lib/motion";
import {
  AlertTriangleIcon,
  CloseIcon,
  DownloadIcon,
  PrinterIcon,
  RotateCcwIcon,
} from "@/components/svg/UiIcons";

interface CodesModalProps {
  open: boolean;
  codes: string[];
  onDownloadCsv: () => void;
  onPrint: () => void;
  onClose: () => void;
}

export function CodesModal({
  open,
  codes,
  onDownloadCsv,
  onPrint,
  onClose,
}: CodesModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="codes-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1933]/60 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className="card-tactile flex max-h-[88dvh] w-full max-w-[780px] flex-col p-5 sm:p-7"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="codes-modal-title"
              className="m-0 text-[22px] font-normal text-[#102448]"
            >
              一次性投票码（共 {codes.length} 个）
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-[#526380]">
              原始票码仅在当前页面显示一次；若关闭后遗失，只能重新生成并作废旧票码。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[rgba(16,36,72,0.16)] bg-[#F5F7FB] text-[#102448] hover:bg-[#DCE6FF]"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] p-3 sm:p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {codes.map((code, index) => (
              <div
                key={code}
                className="font-code flex items-center justify-between rounded-xl border border-[rgba(16,36,72,0.14)] bg-[#FFFFFF] px-3 py-2 text-[14px]"
              >
                <span className="text-[12px] text-[#526380]">
                  {String(index + 1).padStart(3, "0")}
                </span>
                <strong className="font-normal tracking-[0.06em] text-[#102448]">
                  {code}
                </strong>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onDownloadCsv}
            className="pill-tactile flex min-h-11 cursor-pointer items-center gap-2 bg-[#FFFFFF] px-4 py-2 text-[14px] text-[#102448]"
          >
            <DownloadIcon className="h-4 w-4 text-[#3152F4]" />
            <span>下载 CSV</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="pill-tactile flex min-h-11 cursor-pointer items-center gap-2 bg-[#DCE6FF] px-4 py-2 text-[14px] text-[#102448]"
          >
            <PrinterIcon className="h-4 w-4 text-[#3152F4]" />
            <span>打印票码</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="pill-tactile--blue-shadow min-h-11 cursor-pointer bg-[#102448] px-5 py-2 text-[14px] text-[#FFFFFF]"
          >
            我已保存，关闭
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  danger = true,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    if (!open || busy) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-admin-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1933]/60 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onCancel();
      }}
    >
      <div ref={cardRef} className="card-tactile w-full max-w-[440px] p-6">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#102448] ${
              danger
                ? "bg-[#FEE2E2] text-[#B91C1C]"
                : "bg-[#DCE6FF] text-[#3152F4]"
            }`}
          >
            <AlertTriangleIcon className="h-5 w-5" />
          </div>
          <h2
            id="confirm-admin-title"
            className="m-0 text-[20px] font-normal text-[#102448]"
          >
            {title}
          </h2>
        </div>

        <p className="mt-4 mb-0 whitespace-pre-line text-[14px] leading-relaxed text-[#526380]">
          {message}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="pill-tactile min-h-11 cursor-pointer bg-[#FFFFFF] px-5 py-2 text-[14px] text-[#102448]"
          >
            取消
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`pill-tactile min-h-11 cursor-pointer px-5 py-2 text-[14px] text-[#FFFFFF] disabled:opacity-60 ${
              danger ? "bg-[#D93848]" : "bg-[#102448]"
            }`}
          >
            {busy ? "正在处理…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResetRoundModalProps {
  open: boolean;
  round: number;
  submitted: number;
  totalCodes: number;
  busy: boolean;
  errorText: string;
  onCancel: () => void;
  onConfirmReset: () => void;
}

export function ResetRoundModal(props: ResetRoundModalProps) {
  if (!props.open) return null;
  return <ResetRoundModalContent {...props} />;
}

function ResetRoundModalContent({
  open,
  round,
  submitted,
  totalCodes,
  busy,
  errorText,
  onCancel,
  onConfirmReset,
}: ResetRoundModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [confirmInput, setConfirmInput] = useState("");

  useModalMotion(open, backdropRef, cardRef);

  useEffect(() => {
    if (errorText) shakeElement(inputRef.current);
  }, [errorText]);

  const ready = confirmInput.trim().toUpperCase() === "RESET";

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-round-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1933]/60 px-4 py-6 backdrop-blur-xs"
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onCancel();
      }}
    >
      <div ref={cardRef} className="card-tactile w-full max-w-[460px] p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#102448] bg-[#FEE2E2] text-[#B91C1C]">
            <RotateCcwIcon className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="reset-round-title"
              className="m-0 text-[20px] font-normal text-[#102448]"
            >
              重置本场并重新测试？
            </h2>
            <p className="mt-0.5 mb-0 text-[13px] text-[#526380]">
              清空票码与选票并回到「准备中」，候选人及规则保留。
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB] p-3 text-center text-[13px]">
          <div>
            <div className="text-[#526380]">当前轮次</div>
            <strong className="font-normal text-[#102448]">第 {round} 轮</strong>
          </div>
          <div>
            <div className="text-[#526380]">已提交选票</div>
            <strong className="font-code font-normal text-[#102448]">
              {submitted} 张
            </strong>
          </div>
          <div>
            <div className="text-[#526380]">已生成票码</div>
            <strong className="font-code font-normal text-[#102448]">
              {totalCodes} 个
            </strong>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[rgba(16,36,72,0.12)] bg-[#E9F0FF]/65 px-3.5 py-2.5 text-[12px] text-[#102448]">
          系统会自动将当前数据备份至{" "}
          <code className="font-code">data/archives/</code>，仅作备份，不会自动恢复。
        </div>

        <label
          htmlFor="reset-confirm-input"
          className="mt-4 block text-[13px] text-[#102448]"
        >
          请输入 <strong className="font-code">RESET</strong> 确认重置
        </label>
        <input
          ref={inputRef}
          id="reset-confirm-input"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="RESET"
          value={confirmInput}
          onChange={(event) => setConfirmInput(event.target.value)}
          className="font-code mt-2 h-11 w-full rounded-xl border-[1.5px] border-[#102448] bg-[#F5F7FB] px-3.5 text-center text-[16px] tracking-[0.14em] text-[#102448] uppercase focus:border-[#D93848] focus:bg-[#FFFFFF] focus:outline-none"
        />

        {errorText ? (
          <p
            role="alert"
            className="mt-2.5 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3 py-2 text-[13px] text-[#B91C1C]"
          >
            {errorText}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="pill-tactile min-h-11 cursor-pointer bg-[#FFFFFF] px-5 py-2 text-[14px] text-[#102448]"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!ready || busy}
            onClick={onConfirmReset}
            className="pill-tactile min-h-11 cursor-pointer bg-[#D93848] px-5 py-2 text-[14px] text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {busy ? "正在备份并重置…" : "确认重置"}
          </button>
        </div>
      </div>
    </div>
  );
}
