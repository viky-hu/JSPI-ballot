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
import {
  VotingApiError,
  formatZhDateTime,
  requestVotingJson,
} from "@/lib/voting-client";
import type {
  AdminSessionResponse,
  AdminState,
  GenerateCodesResponse,
  ResetResponse,
  SecondCandidateResult,
} from "@/lib/voting-types";
import { MascotBadgeSvg } from "@/components/svg/BallotGlyphs";
import {
  DownloadIcon,
  MenuToggleIcon,
  MonitorIcon,
  PrinterIcon,
  RefreshIcon,
  RotateCcwIcon,
} from "@/components/svg/UiIcons";
import {
  OfficialSealStampSvg,
  ProgressGaugeSvg,
} from "@/components/svg/VotingMotionArt";
import { AdminLoginView } from "./AdminLoginView";
import {
  AdminMobileNavDrawer,
  AdminSidebar,
  type AdminRoundStatus,
} from "./AdminSidebar";
import {
  CodesModal,
  ConfirmModal,
  ResetRoundModal,
} from "./AdminModals";
import { downloadCodesCsv, printCodesSheet } from "./printCodesSheet";

gsap.registerPlugin(useGSAP);

type PendingConfirmAction =
  | { kind: "regenerate"; count: number }
  | { kind: "open" }
  | { kind: "close" };

export function AdminConsole() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [authState, setAuthState] = useState<"checking" | "login" | "authed">(
    "checking",
  );
  const [loginError, setLoginError] = useState("");
  const [adminState, setAdminState] = useState<AdminState | null>(null);
  const [bannerError, setBannerError] = useState("");
  const [syncOnline, setSyncOnline] = useState(true);
  const [rawCodes, setRawCodes] = useState<string[]>([]);
  const [codeCountInput, setCodeCountInput] = useState("160");
  const [codesModalOpen, setCodesModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetError, setResetError] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pulsedIds, setPulsedIds] = useState<Set<string>>(new Set());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevAgreeMapRef = useRef<Map<string, number>>(new Map());
  const dashboardAnimatedRef = useRef(false);

  usePointerEyes(rootRef, [authState]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const applyAdminState = useCallback((next: AdminState) => {
    const prevMap = prevAgreeMapRef.current;
    const changed = new Set<string>();
    if (prevMap.size > 0) {
      for (const item of next.results) {
        if ((prevMap.get(`f-${item.id}`) ?? item.agree) < item.agree) {
          changed.add(`f-${item.id}`);
        }
      }
      for (const item of next.secondResults) {
        if ((prevMap.get(`s-${item.id}`) ?? item.agree) < item.agree) {
          changed.add(`s-${item.id}`);
        }
      }
    }
    const nextMap = new Map<string, number>();
    for (const item of next.results) nextMap.set(`f-${item.id}`, item.agree);
    for (const item of next.secondResults) {
      nextMap.set(`s-${item.id}`, item.agree);
    }
    prevAgreeMapRef.current = nextMap;

    setAdminState(next);
    if (changed.size > 0) {
      setPulsedIds(changed);
      window.setTimeout(() => setPulsedIds(new Set()), 900);
    }
  }, []);

  const handleUnauthorized = useCallback(
    (msg = "管理登录已失效，请重新输入密码") => {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
      dashboardAnimatedRef.current = false;
      setAuthState("login");
      setLoginError(msg);
    },
    [],
  );

  const refreshState = useCallback(
    async (silent = false): Promise<boolean> => {
      try {
        const next = await requestVotingJson<AdminState>("/api/admin/state");
        applyAdminState(next);
        setBannerError("");
        setSyncOnline(true);
        return true;
      } catch (error) {
        if (error instanceof VotingApiError && error.code === "UNAUTHORIZED") {
          handleUnauthorized();
          return false;
        }
        setSyncOnline(false);
        if (!silent) {
          setBannerError(
            error instanceof Error ? error.message : "数据同步失败",
          );
        }
        return false;
      }
    },
    [applyAdminState, handleUnauthorized],
  );

  useEffect(() => {
    (async () => {
      try {
        const session = await requestVotingJson<AdminSessionResponse>(
          "/api/admin/session",
        );
        if (session.authenticated) {
          await refreshState(true);
          setAuthState("authed");
        } else {
          setAuthState("login");
        }
      } catch (error) {
        setAuthState("login");
        setLoginError(
          error instanceof Error ? error.message : "无法连接投票服务",
        );
      }
    })();
  }, [refreshState]);

  useEffect(() => {
    if (authState !== "authed") return;

    const es = new EventSource("/api/admin/events");
    eventSourceRef.current = es;
    es.addEventListener("state", (event) => {
      try {
        const next = JSON.parse((event as MessageEvent).data) as AdminState;
        applyAdminState(next);
        setSyncOnline(true);
        setBannerError("");
      } catch {
        // 忽略单次异常事件
      }
    });
    es.onopen = () => setSyncOnline(true);
    es.onerror = () => setSyncOnline(false);

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshState(true);
      }
    }, 8000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshState(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      es.close();
      eventSourceRef.current = null;
      window.clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authState, applyAdminState, refreshState]);

  useGSAP(
    () => {
      if (authState !== "authed" || dashboardAnimatedRef.current) return;
      const root = rootRef.current;
      if (!root) return;
      dashboardAnimatedRef.current = true;
      ensureMotionEases();
      const select = gsap.utils.selector(root);
      const cards = select<HTMLElement>("[data-admin-card]");
      if (!cards.length) return;
      if (prefersReducedMotion()) {
        gsap.set(cards, { autoAlpha: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 18, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.055,
          ease: MOTION_EASES.pop,
          clearProps: "willChange",
        },
      );
    },
    { scope: rootRef, dependencies: [authState] },
  );

  async function executeGenerateCodes(count: number) {
    setActionBusy(true);
    try {
      const result = await requestVotingJson<GenerateCodesResponse>(
        "/api/admin/codes/generate",
        {
          method: "POST",
          body: JSON.stringify({ count }),
        },
      );
      setRawCodes(result.codes);
      setConfirmAction(null);
      await refreshState(true);
      setCodesModalOpen(true);
      showToast(`已生成 ${result.codes.length} 个一次性投票码`);
    } catch (error) {
      if (error instanceof VotingApiError && error.code === "UNAUTHORIZED") {
        setConfirmAction(null);
        handleUnauthorized("登录已失效，请重新登录");
      } else {
        showToast(error instanceof Error ? error.message : "生成失败");
      }
    } finally {
      setActionBusy(false);
    }
  }

  function handleRequestGenerateCodes() {
    if (!adminState) return;
    const count = Number(codeCountInput);
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
      showToast("票码数量应为 1 到 1000 的整数");
      return;
    }
    if (adminState.totalCodes > 0) {
      setConfirmAction({ kind: "regenerate", count });
      return;
    }
    void executeGenerateCodes(count);
  }

  async function handleConfirmModalAction() {
    if (!confirmAction) return;
    if (confirmAction.kind === "regenerate") {
      await executeGenerateCodes(confirmAction.count);
      return;
    }

    setActionBusy(true);
    try {
      if (confirmAction.kind === "open") {
        const next = await requestVotingJson<AdminState>("/api/admin/open", {
          method: "POST",
          body: "{}",
        });
        applyAdminState(next);
        setConfirmAction(null);
        showToast("投票已开始，可切换至会场大屏展示");
      } else if (confirmAction.kind === "close") {
        const next = await requestVotingJson<AdminState>("/api/admin/close", {
          method: "POST",
          body: "{}",
        });
        applyAdminState(next);
        setConfirmAction(null);
        showToast("投票已结束，结果已封存");
      }
    } catch (error) {
      if (error instanceof VotingApiError && error.code === "UNAUTHORIZED") {
        setConfirmAction(null);
        handleUnauthorized("登录已失效，请重新登录");
      } else {
        showToast(error instanceof Error ? error.message : "操作失败");
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handleConfirmReset() {
    setActionBusy(true);
    setResetError("");
    try {
      const result = await requestVotingJson<ResetResponse>("/api/admin/reset", {
        method: "POST",
        body: JSON.stringify({ confirm: "RESET" }),
      });
      setRawCodes([]);
      prevAgreeMapRef.current.clear();
      applyAdminState(result);
      setResetModalOpen(false);
      const prevCount = result.resetInfo?.previous?.submitted ?? 0;
      showToast(
        `已重置为第 ${result.round} 轮，上一轮 ${prevCount} 张选票已备份`,
      );
    } catch (error) {
      if (error instanceof VotingApiError && error.code === "UNAUTHORIZED") {
        setResetModalOpen(false);
        handleUnauthorized("登录已失效，请重新登录");
      } else {
        setResetError(error instanceof Error ? error.message : "重置失败");
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await requestVotingJson<{ ok: true }>("/api/admin/logout", {
        method: "POST",
        body: "{}",
      });
    } catch {
      // 忽略网络错误，直接退出登录态
    }
    handleUnauthorized("");
  }

  function handleDownloadRawCsv() {
    if (!downloadCodesCsv(rawCodes)) {
      showToast("当前页面没有可下载的原始票码，请重新生成");
    }
  }

  function handlePrintRawCodes() {
    if (!rawCodes.length) {
      showToast("当前页面没有可打印的原始票码，请重新生成");
      return;
    }
    printCodesSheet({
      codes: rawCodes,
      title: adminState?.title || "学生代表大会",
      subtitle: adminState?.subtitle || "选举",
      onBlocked: () => showToast("浏览器阻止了打印窗口，请允许弹出窗口后重试"),
    });
  }

  const state = adminState;
  const animatedSubmitted = useAnimatedNumber(state?.submitted ?? 0, 0);
  const animatedTurnout = useAnimatedNumber(Number(state?.turnout || 0), 1);
  const animatedValid = useAnimatedNumber(state?.validBallots ?? 0, 0);
  const animatedCodes = useAnimatedNumber(state?.totalCodes ?? 0, 0);

  if (authState === "checking" || (authState === "authed" && !adminState && !bannerError)) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-surface px-4">
        <div className="card-tactile flex flex-col items-center gap-3 px-8 py-7 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-rose border-t-brand" />
          <p className="m-0 text-[15px] text-muted">
            {authState === "checking" ? "正在核验管理会话…" : "正在同步后台数据…"}
          </p>
        </div>
      </div>
    );
  }

  if (authState === "login") {
    return (
      <AdminLoginView
        initialError={loginError}
        onLoginSuccess={async () => {
          setAuthState("checking");
          const ok = await refreshState();
          if (ok) setAuthState("authed");
        }}
      />
    );
  }

  const statusLabels: Record<string, string> = {
    draft: "准备中",
    open: "进行中",
    closed: "已结束",
  };
  const statusHints: Record<string, string> = {
    draft: state?.totalCodes ? "已生成票码，可开始投票" : "生成票码后可开始投票",
    open: "正在接收匿名选票",
    closed: "结果已封存，不可修改",
  };
  const status = state?.status || "draft";
  const denominator = state ? state.totalCodes || state.expectedVoters : 160;
  const isPristine = Boolean(
    state &&
      state.status === "draft" &&
      state.totalCodes === 0 &&
      state.submitted === 0,
  );

  const confirmDialogConfig = confirmAction
    ? confirmAction.kind === "regenerate"
      ? {
          title: "重新生成全部票码？",
          message: `服务器中已有 ${state?.totalCodes ?? 0} 个票码。\n重新生成后，旧票码和当前页面中的旧票码将全部作废。`,
          confirmLabel: "作废旧码并重新生成",
          danger: true,
        }
      : confirmAction.kind === "open"
        ? {
            title: "开始正式投票？",
            message: `开始后，${state?.totalCodes ?? 0} 个投票码生效，大屏切换为投票页面。\n\n请确认票码已打印、手机访问正常。`,
            confirmLabel: "确认开始投票",
            danger: false,
          }
        : {
            title: "结束投票并封存结果？",
            message: `当前已有 ${state?.submitted ?? 0} 位代表提交选票。\n\n结束后，未使用票码失效，结果封存且不可重新开放。`,
            confirmLabel: "确认结束并封存",
            danger: true,
          }
    : null;

  const navProps = {
    status: status as AdminRoundStatus,
    statusLabel: statusLabels[status] ?? statusLabels.draft,
    statusHint: statusHints[status] ?? statusHints.draft,
    round: state?.round || 1,
    submitted: state?.submitted ?? 0,
    denominator,
    onLogout: () => void handleLogout(),
  };

  const committeeResultsByUnit = new Map<
    string,
    { item: SecondCandidateResult; candidateNumber: number }[]
  >();
  state?.secondResults.forEach((item, index) => {
    const entry = { item, candidateNumber: index + 1 };
    const unitResults = committeeResultsByUnit.get(item.group);
    if (unitResults) unitResults.push(entry);
    else committeeResultsByUnit.set(item.group, [entry]);
  });

  return (
    <div
      ref={rootRef}
      className="min-h-[100dvh] bg-surface text-ink lg:flex"
    >
      {/* Desktop Sidebar */}
      <AdminSidebar {...navProps} />

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-ink/14 bg-surface/94 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-ink bg-paper text-ink lg:hidden"
                aria-label="返回首页"
              >
                <MascotBadgeSvg className="h-6 w-5" />
              </Link>
              <div className="min-w-0">
                <h1 className="m-0 truncate text-[18px] font-normal text-ink sm:text-[21px]">
                  {state?.title || "江苏警官学院第八次学生代表大会"}
                </h1>
                <span className="block truncate text-[12px] text-muted">
                  {state?.subtitle || "学生会主席团及常任代表选举"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[12px] ${
                  syncOnline
                    ? "border-success/30 bg-success-soft text-success"
                    : "border-danger/30 bg-danger-strong text-danger"
                }`}
              >
                <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" aria-hidden="true">
                  {syncOnline ? (
                    <circle
                      cx="7"
                      cy="7"
                      r="5"
                      fill="var(--site-success)"
                      fillOpacity="0.25"
                      className="animate-ping"
                      style={{ transformOrigin: "7px 7px" }}
                    />
                  ) : null}
                  <circle
                    cx="7"
                    cy="7"
                    r="3.5"
                    fill={syncOnline ? "var(--site-success)" : "var(--site-danger)"}
                  />
                </svg>
                <span>{syncOnline ? "实时同步" : "连接中断"}</span>
              </span>

              <button
                type="button"
                onClick={async () => {
                  const ok = await refreshState();
                  if (ok) showToast("数据已刷新");
                }}
                className="button-raised flex min-h-11 cursor-pointer items-center gap-1.5 bg-paper px-3.5 py-1.5 text-[13px] text-ink"
              >
                <RefreshIcon className="h-4 w-4 text-brand" />
                <span>刷新</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-expanded={mobileNavOpen}
                aria-controls="admin-mobile-nav-drawer"
                aria-label={mobileNavOpen ? "关闭后台导航" : "打开后台导航"}
                className="button-raised flex h-11 w-11 cursor-pointer items-center justify-center bg-rose text-ink lg:hidden"
              >
                <MenuToggleIcon open={mobileNavOpen} className="h-5 w-5" />
              </button>
            </div>
          </div>

          <AdminMobileNavDrawer
            {...navProps}
            open={mobileNavOpen}
            onClose={() => setMobileNavOpen(false)}
          />
        </header>

        <main className="mx-auto max-w-[1220px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {bannerError ? (
            <div
              role="alert"
              className="border border-danger/35 bg-danger-soft px-4 py-3 text-[14px] text-danger"
            >
              {bannerError}
            </div>
          ) : null}

          {/* 4 KPI Cards */}
          <section
            id="overview"
            aria-label="投票数据总览"
            className="scroll-mt-24 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article
              data-admin-card=""
              className="card-tactile border-primary/30 bg-vermillion-soft p-5 text-primary-shadow shadow-[-4px_4px_0_var(--site-brand)]"
            >
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span>已投票代表</span>
                <span className="shrink-0 bg-primary px-2.5 py-0.5 text-[11px] text-paper">
                  第 {state?.round || 1} 轮
                </span>
              </div>
              <div className="font-code mt-2 flex items-baseline gap-1.5">
                <strong className="text-[34px] leading-none font-normal">
                  {animatedSubmitted}
                </strong>
                <span className="text-[14px] text-primary-hover">
                  / {denominator} 人
                </span>
              </div>
              <p className="mt-2 mb-0 text-[12px] text-primary-hover">
                {status === "draft"
                  ? "尚未开始投票"
                  : status === "open"
                    ? `投票进行中 · 剩余 ${Math.max(
                        0,
                        denominator - (state?.submitted ?? 0),
                      )} 人`
                    : `已结束 · 共 ${denominator} 个有效投票码`}
              </p>
            </article>

            <article
              data-admin-card=""
              className="card-soft flex items-center justify-between gap-3 p-5"
            >
              <div>
                <div className="text-[13px] text-muted">投票率</div>
                <div className="font-code mt-2 flex items-baseline gap-1">
                  <strong className="text-[34px] leading-none font-normal text-ink">
                    {animatedTurnout}
                  </strong>
                  <span className="text-[15px] text-muted">%</span>
                </div>
                <p className="mt-2 mb-0 text-[12px] text-muted">
                  按已生成票码统计
                </p>
              </div>
              <ProgressGaugeSvg
                percent={Math.round(Number(state?.turnout || 0))}
                sizeClass="h-18 w-18"
              />
            </article>

            <article data-admin-card="" className="card-soft p-5">
              <div className="text-[13px] text-muted">有效票</div>
              <div className="font-code mt-2 flex items-baseline gap-1.5">
                <strong className="text-[34px] leading-none font-normal text-ink">
                  {animatedValid}
                </strong>
                <span className="text-[14px] text-muted">张</span>
              </div>
              <p className="mt-2 mb-0 text-[12px] text-muted">
                无效票{" "}
                <strong className="font-code font-normal text-ink">
                  {state?.invalidBallots ?? 0}
                </strong>{" "}
                张
              </p>
            </article>

            <article data-admin-card="" className="card-soft p-5">
              <div className="text-[13px] text-muted">一次性投票码</div>
              <div className="font-code mt-2 flex items-baseline gap-1.5">
                <strong className="text-[34px] leading-none font-normal text-ink">
                  {animatedCodes}
                </strong>
                <span className="text-[14px] text-muted">个已生成</span>
              </div>
              <p className="mt-2 mb-0 text-[12px] text-muted">
                已使用{" "}
                <span className="font-code text-ink">
                  {state?.usedCodes ?? 0}
                </span>{" "}
                · 未使用{" "}
                <span className="font-code text-ink">
                  {state?.unusedCodes ?? 0}
                </span>
              </p>
            </article>
          </section>

          {/* Overview: Control Panel + First Contest Tally */}
          <section
            className="grid grid-cols-1 gap-6 xl:grid-cols-[400px_1fr]"
          >
            {/* Voting Control */}
            <article data-admin-card="" className="card-tactile p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-ink/10 pb-3.5">
                <h2 className="m-0 text-[20px] font-normal text-ink">
                  投票控制
                </h2>
                <span className="border border-ink bg-rose px-3 py-1 text-[12px] text-ink">
                  {statusLabels[status]}
                </span>
              </div>

              {status === "draft" ? (
                <div className="mt-4 space-y-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-code bg-ink px-2 py-0.5 text-[11px] text-paper">
                        01
                      </span>
                      <h3 className="m-0 text-[16px] font-normal text-ink">
                        生成一次性投票码
                      </h3>
                    </div>
                    <p className="mt-1.5 mb-0 text-[13px] text-muted">
                      原始票码仅显示一次，生成后请立即下载 CSV 或打印。
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                      <label htmlFor="code-count-input" className="sr-only">
                        票码数量
                      </label>
                      <div className="flex h-11 items-center border-[1.5px] border-ink bg-surface px-3">
                        <input
                          id="code-count-input"
                          type="number"
                          min={1}
                          max={1000}
                          inputMode="numeric"
                          value={codeCountInput}
                          onChange={(event) =>
                            setCodeCountInput(event.target.value)
                          }
                          className="font-code w-16 bg-transparent text-[16px] text-ink focus:outline-none"
                        />
                        <span className="text-[13px] text-muted">个</span>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={handleRequestGenerateCodes}
                        className="button-raised--primary min-h-11 flex-1 cursor-pointer px-4 py-2 text-[14px] disabled:opacity-60"
                      >
                        生成投票码
                      </button>
                    </div>

                    {state && state.totalCodes > 0 ? (
                      <p className="mt-2.5 mb-0 bg-rose-soft px-3 py-2 text-[12px] text-ink">
                        {rawCodes.length > 0
                          ? `已生成 ${state.totalCodes} 个票码。重新生成将使旧票码作废。`
                          : `服务器已有 ${state.totalCodes} 个票码。如未保存，请重新生成；旧票码将作废。`}
                      </p>
                    ) : null}

                    {rawCodes.length > 0 ? (
                      <div className="mt-3 space-y-2 border border-brand/30 bg-surface p-3">
                        <div className="text-[12px] text-brand">
                          本次生成的 {rawCodes.length} 个票码已暂存当前页面
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setCodesModalOpen(true)}
                            className="min-h-11 cursor-pointer border border-ink bg-paper px-3 py-1.5 text-[12px] text-ink"
                          >
                            查看票码
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadRawCsv}
                            className="flex min-h-11 cursor-pointer items-center gap-1 border border-ink bg-paper px-3 py-1.5 text-[12px] text-ink"
                          >
                            <DownloadIcon className="h-3.5 w-3.5 text-brand" />
                            <span>下载 CSV</span>
                          </button>
                          <button
                            type="button"
                            onClick={handlePrintRawCodes}
                            className="flex min-h-11 cursor-pointer items-center gap-1 border border-ink bg-rose px-3 py-1.5 text-[12px] text-ink"
                          >
                            <PrinterIcon className="h-3.5 w-3.5 text-brand" />
                            <span>打印票码</span>
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="border-t border-ink/10 pt-4">
                    <div className="flex items-center gap-2">
                      <span className="font-code bg-ink px-2 py-0.5 text-[11px] text-paper">
                        02
                      </span>
                      <h3 className="m-0 text-[16px] font-normal text-ink">
                        开始投票
                      </h3>
                    </div>
                    <p className="mt-1.5 mb-3 text-[13px] text-muted">
                      开始后大屏自动切换为扫码与实时进度页面，不能再新增票码。
                    </p>
                    <button
                      type="button"
                      disabled={!state || state.totalCodes === 0 || actionBusy}
                      onClick={() => setConfirmAction({ kind: "open" })}
                      className="button-raised--primary min-h-12 w-full cursor-pointer px-5 py-3 text-[15px] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      开始投票
                    </button>
                  </div>
                </div>
              ) : null}

              {status === "open" ? (
                <div className="mt-4 space-y-4">
                  <div className="border border-success/35 bg-success-soft/55 p-4">
                    <div className="flex items-center gap-2 text-[14px] text-success">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-success" />
                      <span>投票进行中</span>
                    </div>
                    <p className="mt-1.5 mb-0 text-[13px] text-ink">
                      开始于 {formatZhDateTime(state?.openedAt)}
                    </p>
                    <p className="mt-1 mb-0 text-[12px] text-muted">
                      后台实时同步所有票数，会场大屏仅显示总投票进度。
                    </p>
                  </div>

                  <Link
                    href="/screen"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button-raised flex min-h-11 w-full items-center justify-center gap-2 bg-rose px-4 py-2.5 text-[14px] text-ink no-underline"
                  >
                    <MonitorIcon className="h-4 w-4 text-brand" />
                    <span>查看会场大屏展示页</span>
                  </Link>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setConfirmAction({ kind: "close" })}
                    className="button-raised min-h-12 w-full cursor-pointer bg-danger px-5 py-3 text-[15px] text-paper"
                  >
                    结束投票并封存结果
                  </button>
                  <p className="m-0 text-center text-[12px] text-muted">
                    结束后不可重新开放本轮投票
                  </p>
                </div>
              ) : null}

              {status === "closed" ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-3 border border-ink/14 bg-rose-soft/70 p-4">
                    <OfficialSealStampSvg
                      label="结果封存"
                      className="h-14 w-14 shrink-0"
                    />
                    <div>
                      <div className="text-[15px] text-ink">
                        投票已结束，结果已封存
                      </div>
                      <p className="mt-1 mb-0 text-[12px] text-muted">
                        封存时间：{formatZhDateTime(state?.closedAt, true)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <a
                      href="/api/admin/export/summary.csv"
                      className="button-raised--primary flex min-h-11 w-full items-center justify-center gap-2 px-4 py-2.5 text-[14px] no-underline"
                    >
                      <DownloadIcon className="h-4 w-4" />
                      <span>下载计票汇总 CSV</span>
                    </a>
                    <a
                      href="/api/admin/export/ballots.csv"
                      className="button-raised flex min-h-11 w-full items-center justify-center gap-2 bg-paper px-4 py-2.5 text-[14px] text-ink no-underline"
                    >
                      <DownloadIcon className="h-4 w-4 text-brand" />
                      <span>下载匿名选票明细 CSV</span>
                    </a>
                  </div>
                </div>
              ) : null}
            </article>

            {/* First Contest Tally Table */}
            <article
              id="presidium-tally"
              data-admin-card=""
              className="card-tactile min-w-0 scroll-mt-24 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3.5">
                <h2 className="m-0 text-[20px] font-normal text-ink">
                  主席团候选人实时计票
                </h2>
                <span className="text-[12px] text-muted">
                  更新于 {formatZhDateTime(state?.updatedAt, true)}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[500px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-ink/14 text-[12px] text-muted">
                      <th className="py-2.5 pr-3 font-normal">候选人</th>
                      <th className="px-2 py-2.5 font-normal">同意</th>
                      <th className="px-2 py-2.5 font-normal">不同意</th>
                      <th className="px-2 py-2.5 font-normal">弃权</th>
                      <th className="py-2.5 pl-3 font-normal">同意率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(state?.results || []).map((item, idx) => {
                      const pulsed = pulsedIds.has(`f-${item.id}`);
                      return (
                        <tr
                          key={item.id}
                          className="border-b border-ink/8"
                        >
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="font-code flex h-6 w-6 shrink-0 items-center justify-center bg-rose text-[11px] text-ink">
                                {idx + 1}
                              </span>
                              <span className="text-ink">{item.name}</span>
                              {item.note ? (
                                <span className="bg-surface px-2 py-0.5 text-[11px] text-muted">
                                  {item.note}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="font-code px-2 py-3 text-[16px]">
                            <span
                              className={`inline-block px-2 py-0.5 transition-colors duration-300 ${
                                pulsed
                                  ? "bg-brand text-paper"
                                  : "text-brand"
                              }`}
                            >
                              {item.agree}
                            </span>
                          </td>
                          <td className="font-code px-2 py-3 text-muted">
                            {item.disagree}
                          </td>
                          <td className="font-code px-2 py-3 text-muted">
                            {item.abstain}
                          </td>
                          <td className="py-3 pl-3">
                            <div className="flex items-center gap-2.5">
                              <div className="h-2 w-24 overflow-hidden bg-rose">
                                <div
                                  className="h-full w-full origin-left bg-brand transition-transform duration-500"
                                  style={{
                                    transform: `scaleX(${Math.min(
                                      1,
                                      item.rate / 100,
                                    )})`,
                                  }}
                                />
                              </div>
                              <span className="font-code text-[12px] text-ink">
                                {item.rate}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="mt-3 mb-0 text-[12px] text-muted">
                同意率 = 同意票 ÷ 有效票数；系统仅作汇总统计，不自动判定当选。
              </p>
            </article>
          </section>

          {/* First Write-ins */}
          <section data-admin-card="" className="card-soft p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-[18px] font-normal text-ink">
                主席团另选他人统计
              </h2>
              <span className="bg-rose px-3 py-0.5 text-[12px] text-ink">
                {state?.writeIns.length ?? 0} 位
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {!state?.writeIns.length ? (
                <p className="m-0 text-[14px] text-muted">
                  暂时没有代表填写另选他人。
                </p>
              ) : (
                state.writeIns.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-2 border border-ink/16 bg-surface px-3.5 py-1.5 text-[13px] text-ink"
                  >
                    <span>{item.name}</span>
                    <strong className="font-code font-normal text-brand">
                      {item.agree} 票
                    </strong>
                  </span>
                ))
              )}
            </div>
          </section>

          {/* Second Contest Tally Table */}
          <section
            id="committee-tally"
            data-admin-card=""
            className="card-tactile min-w-0 scroll-mt-24 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3.5">
              <h2 className="m-0 text-[20px] font-normal text-ink">
                常任代表候选人实时计票
              </h2>
              <span className="bg-rose-soft px-3 py-1 text-[12px] text-ink">
                应选 10 名 · 每单位最多 1 名
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px] sm:text-[14px]">
                <thead>
                  <tr className="border-b border-ink/14 text-[12px] text-muted">
                    <th scope="col" className="py-2.5 pr-2 font-normal sm:pr-3">选举单位</th>
                    <th scope="col" className="px-1 py-2.5 font-normal sm:px-2">候选人</th>
                    <th scope="col" className="px-1 py-2.5 font-normal sm:px-2">同意</th>
                    <th scope="col" className="px-1 py-2.5 font-normal sm:px-2">不同意</th>
                    <th scope="col" className="px-1 py-2.5 font-normal sm:px-2">弃权</th>
                    <th scope="col" className="py-2.5 pl-1 font-normal sm:pl-3">同意率</th>
                  </tr>
                </thead>
                {[...committeeResultsByUnit].map(([unit, entries]) => (
                  <tbody key={unit} className="border-b border-ink/14 last:border-ink/8">
                    {entries.map(({ item, candidateNumber }, index) => {
                      const pulsed = pulsedIds.has(`s-${item.id}`);
                      return (
                        <tr key={item.id} className="not-last:border-b not-last:border-ink/8">
                          {index === 0 ? (
                            <th
                              scope="rowgroup"
                              rowSpan={entries.length}
                              className="py-2.5 pr-2 align-middle font-normal text-muted sm:pr-3 sm:text-[13px]"
                            >
                              {unit}
                            </th>
                          ) : null}
                          <td className="px-1 py-2.5 sm:px-2">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <span className="font-code flex h-5 w-5 shrink-0 items-center justify-center bg-rose text-[11px] text-ink sm:h-6 sm:w-6">
                                {candidateNumber}
                              </span>
                              <span className="text-ink">{item.name}</span>
                            </div>
                          </td>
                          <td className="font-code px-1 py-2.5 sm:px-2 sm:text-[16px]">
                            <span
                              className={`inline-block px-0.5 py-0.5 transition-colors duration-300 sm:px-2 ${
                                pulsed
                                  ? "bg-brand text-paper"
                                  : "text-brand"
                              }`}
                            >
                              {item.agree}
                            </span>
                          </td>
                          <td className="font-code px-1 py-2.5 text-muted sm:px-2">
                            {item.disagree}
                          </td>
                          <td className="font-code px-1 py-2.5 text-muted sm:px-2">
                            {item.abstain}
                          </td>
                          <td className="py-2.5 pl-1 sm:pl-3">
                            <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2.5">
                              <div className="h-2 w-full max-w-24 overflow-hidden bg-rose sm:w-24">
                                <div
                                  className="h-full w-full origin-left bg-brand transition-transform duration-500"
                                  style={{
                                    transform: `scaleX(${Math.min(
                                      1,
                                      item.rate / 100,
                                    )})`,
                                  }}
                                />
                              </div>
                              <span className="font-code text-[12px] whitespace-nowrap text-ink">
                                {item.rate}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                ))}
              </table>
            </div>
          </section>

          {/* Second Write-ins */}
          <section data-admin-card="" className="card-soft p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-[18px] font-normal text-ink">
                常任代表另选他人统计
              </h2>
              <span className="bg-rose px-3 py-0.5 text-[12px] text-ink">
                {state?.secondWriteIns.length ?? 0} 位
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {!state?.secondWriteIns.length ? (
                <p className="m-0 text-[14px] text-muted">
                  暂时没有代表填写另选他人。
                </p>
              ) : (
                state.secondWriteIns.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-2 border border-ink/16 bg-surface px-3.5 py-1.5 text-[13px] text-ink"
                  >
                    <span>{item.name}</span>
                    <strong className="font-code font-normal text-brand">
                      {item.agree} 票
                    </strong>
                  </span>
                ))
              )}
            </div>
          </section>

          {/* Reset Panel */}
          <section
            id="round-reset"
            data-admin-card=""
            className="card-soft scroll-mt-24 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="m-0 text-[18px] font-normal text-ink">
                    重新使用本场
                  </h2>
                  <span className="bg-rose px-2.5 py-0.5 text-[12px] text-ink">
                    第 {state?.round || 1} 轮
                  </span>
                </div>
                <p className="mt-1 mb-0 text-[13px] text-muted">
                  保留候选人与投票规则，自动归档备份当前数据后清空票码与选票，恢复至「准备中」。
                </p>
                {isPristine ? (
                  <p className="mt-1.5 mb-0 text-[12px] text-brand">
                    当前已是全新的准备状态，可直接生成票码开始测试或正式投票。
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                disabled={isPristine}
                onClick={() => {
                  setResetError("");
                  setResetModalOpen(true);
                }}
                className="button-raised flex min-h-11 shrink-0 cursor-pointer items-center gap-2 bg-danger-soft px-5 py-2.5 text-[14px] text-danger disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcwIcon className="h-4 w-4" />
                <span>重置本场</span>
              </button>
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-2 pb-6 text-[12px] text-muted">
            <span>匿名选票与票码摘要分开保存，不记录任何投票人身份</span>
            <span>最近同步：{formatZhDateTime(state?.updatedAt, true)}</span>
          </footer>
        </main>
      </div>

      <CodesModal
        open={codesModalOpen}
        codes={rawCodes}
        onDownloadCsv={handleDownloadRawCsv}
        onPrint={handlePrintRawCodes}
        onClose={() => setCodesModalOpen(false)}
      />

      {confirmDialogConfig ? (
        <ConfirmModal
          open={Boolean(confirmAction)}
          title={confirmDialogConfig.title}
          message={confirmDialogConfig.message}
          confirmLabel={confirmDialogConfig.confirmLabel}
          danger={confirmDialogConfig.danger}
          busy={actionBusy}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => void handleConfirmModalAction()}
        />
      ) : null}

      <ResetRoundModal
        open={resetModalOpen}
        round={state?.round || 1}
        submitted={state?.submitted ?? 0}
        totalCodes={state?.totalCodes ?? 0}
        busy={actionBusy}
        errorText={resetError}
        onCancel={() => setResetModalOpen(false)}
        onConfirmReset={() => void handleConfirmReset()}
      />

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 border-[1.5px] border-ink bg-ink px-4 py-3 text-center text-[14px] text-paper shadow-[-4px_4px_0_var(--site-brand)]"
        >
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
