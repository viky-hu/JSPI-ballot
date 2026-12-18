"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  MOTION_EASES,
  ensureMotionEases,
  prefersReducedMotion,
  shakeElement,
  usePointerEyes,
} from "@/lib/motion";
import { requestVotingJson } from "@/lib/voting-client";
import { MascotBadgeSvg } from "@/components/svg/BallotGlyphs";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
} from "@/components/svg/UiIcons";
import { BlueprintOrbitBgSvg } from "@/components/svg/VotingMotionArt";

gsap.registerPlugin(useGSAP);

interface AdminLoginViewProps {
  initialError?: string;
  onLoginSuccess: () => Promise<void>;
}

export function AdminLoginView({
  initialError = "",
  onLoginSuccess,
}: AdminLoginViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const inputWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const errorText = localError !== null ? localError : initialError;

  usePointerEyes(rootRef);

  useGSAP(
    () => {
      if (!cardRef.current) return;
      ensureMotionEases();
      if (prefersReducedMotion()) {
        gsap.set(cardRef.current, { autoAlpha: 1, y: 0, scale: 1 });
        return;
      }
      gsap.fromTo(
        cardRef.current,
        { autoAlpha: 0, y: 20, scale: 0.96, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.45,
          ease: MOTION_EASES.pop,
          clearProps: "willChange",
        },
      );
    },
    { scope: rootRef },
  );

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const trimmed = password.trim();
    if (!trimmed) {
      setLocalError("请输入管理员密码");
      shakeElement(inputWrapRef.current);
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setLocalError("");
    try {
      await requestVotingJson<{ ok: true }>("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password: trimmed }),
      });
      await onLoginSuccess();
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "管理员密码不正确",
      );
      shakeElement(inputWrapRef.current);
      inputRef.current?.select();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-[#F5F7FB] px-4 py-8 text-[#102448]"
    >
      <BlueprintOrbitBgSvg theme="light" />

      <div
        ref={cardRef}
        className="card-tactile relative z-10 w-full max-w-[460px] p-6 sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#102448] bg-[#DCE6FF] text-[#3152F4]">
              <LockIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="m-0 text-[23px] font-normal text-[#102448]">
                选举管理后台
              </h1>
              <p className="mt-0.5 mb-0 text-[13px] text-[#526380]">
                苏警众选 · 江苏警官学院
              </p>
            </div>
          </div>
          <MascotBadgeSvg className="h-9 w-8 shrink-0" />
        </div>

        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          <label
            htmlFor="admin-password-input"
            className="block text-[14px] text-[#102448]"
          >
            管理员密码
          </label>
          <div ref={inputWrapRef} className="relative mt-2">
            <input
              ref={inputRef}
              id="admin-password-input"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder="请输入管理员密码"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errorText) setLocalError("");
              }}
              className="font-code h-13 w-full rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] pr-14 pl-4 text-[16px] text-[#102448] focus:border-[#3152F4] focus:bg-[#FFFFFF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setShowPassword((prev) => !prev);
                inputRef.current?.focus();
              }}
              aria-label={showPassword ? "隐藏密码" : "显示密码"}
              className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[#526380] hover:bg-[#DCE6FF] hover:text-[#102448]"
            >
              {showPassword ? (
                <EyeOffIcon className="h-5 w-5" />
              ) : (
                <EyeIcon className="h-5 w-5" />
              )}
            </button>
          </div>

          <p className="mt-2.5 mb-0 text-[12px] leading-relaxed text-[#526380]">
            初始密码保存在{" "}
            <code className="font-code rounded bg-[#E9F0FF] px-1.5 py-0.5 text-[#102448]">
              投票工具-当前成果源码/voting-tool/data/admin-password.txt
            </code>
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
            <span>{submitting ? "正在验证…" : "进入管理后台"}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[rgba(16,36,72,0.1)] pt-4 text-[13px] text-[#526380]">
          <span>仅限选举工作人员使用</span>
          <Link href="/" className="text-[#3152F4] no-underline hover:underline">
            返回投票首页
          </Link>
        </div>
      </div>
    </div>
  );
}
