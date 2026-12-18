"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  ADMIN_BRAND,
  ADMIN_EXTERNAL_LINKS,
  BRAND_NAME,
  type AdminExternalLinkConfig,
} from "@/config/site";
import {
  MOTION_EASES,
  ensureMotionEases,
  prefersReducedMotion,
} from "@/lib/motion";
import { MascotBadgeSvg } from "@/components/svg/BallotGlyphs";
import {
  BallotBoxIcon,
  ExternalLinkIcon,
  LogOutIcon,
  MonitorIcon,
} from "@/components/svg/UiIcons";
import {
  RoundStatusDialSvg,
  SidebarBlueprintPatternSvg,
} from "@/components/svg/VotingMotionArt";

gsap.registerPlugin(useGSAP);

export type AdminRoundStatus = "draft" | "open" | "closed";

export interface AdminNavigationProps {
  status: AdminRoundStatus;
  statusLabel: string;
  statusHint: string;
  round: number;
  submitted: number;
  denominator: number;
  onLogout: () => void;
}

function ExternalPortalIcon({
  id,
  className,
}: {
  id: AdminExternalLinkConfig["id"];
  className?: string;
}) {
  return id === "screen" ? (
    <MonitorIcon className={className} />
  ) : (
    <BallotBoxIcon className={className} />
  );
}

/**
 * Light-paper tactile sidebar for desktop admin console.
 */
export function AdminSidebar({
  status,
  statusLabel,
  statusHint,
  round,
  submitted,
  denominator,
  onLogout,
}: AdminNavigationProps) {
  const asideRef = useRef<HTMLElement>(null);
  const ratio =
    denominator > 0 ? Math.max(0, Math.min(1, submitted / denominator)) : 0;

  useGSAP(
    () => {
      const aside = asideRef.current;
      if (!aside) return;
      ensureMotionEases();
      const select = gsap.utils.selector(aside);
      const items = select<HTMLElement>("[data-sidebar-item]");
      if (!items.length) return;

      if (prefersReducedMotion()) {
        gsap.set(items, { autoAlpha: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        items,
        { autoAlpha: 0, y: 10, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.04,
          ease: MOTION_EASES.pop,
          clearProps: "willChange",
        },
      );
    },
    { scope: asideRef },
  );

  useGSAP(
    () => {
      const aside = asideRef.current;
      if (!aside) return;
      const select = gsap.utils.selector(aside);
      const orbit = select<SVGGElement>("[data-status-orbit]");
      if (!orbit.length) return;

      if (status !== "open" || prefersReducedMotion()) {
        gsap.set(orbit, { rotation: 0 });
        return;
      }

      gsap.to(orbit, {
        rotation: 360,
        duration: 20,
        ease: "none",
        repeat: -1,
      });
    },
    { scope: asideRef, dependencies: [status] },
  );

  return (
    <aside
      ref={asideRef}
      className="no-scrollbar relative hidden w-[264px] shrink-0 flex-col justify-between overflow-y-auto border-r-[1.5px] border-[rgba(16,36,72,0.14)] bg-[#FFFFFF] px-4 py-4 text-[#102448] lg:sticky lg:top-0 lg:flex lg:h-[100dvh]"
    >
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <SidebarBlueprintPatternSvg className="h-full w-full" />
      </div>

      <div className="relative z-10 space-y-4">
        {/* Brand Home Card */}
        <Link
          data-sidebar-item=""
          href="/"
          className="flex items-center gap-3 rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] px-3.5 py-2.5 text-[#102448] no-underline shadow-[-3px_3px_0_#102448] transition-transform duration-150 hover:translate-x-[1px] hover:-translate-y-[1px]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#102448]/15 bg-[#FFFFFF] text-[#102448]">
            <MascotBadgeSvg className="h-7 w-6" />
          </div>
          <div className="min-w-0">
            <strong className="block truncate text-[16px] leading-tight font-normal text-[#102448]">
              {BRAND_NAME}
            </strong>
            <span className="block truncate text-[12px] text-[#526380]">
              {ADMIN_BRAND.subtitle}
            </span>
          </div>
        </Link>

        {/* External Portals */}
        <div data-sidebar-item="">
          <div className="mb-1.5 px-1 text-[11px] tracking-[0.06em] text-[#526380]">
            {ADMIN_BRAND.portalGroupLabel}
          </div>
          <div className="space-y-1.5">
            {ADMIN_EXTERNAL_LINKS.map((portal) => (
              <Link
                key={portal.id}
                href={portal.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2.5 rounded-xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB]/80 px-3 py-2 text-[#102448] no-underline transition-colors hover:border-[#102448] hover:bg-[#FFFFFF]"
              >
                <ExternalPortalIcon
                  id={portal.id}
                  className="h-4 w-4 shrink-0 text-[#3152F4]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] leading-tight text-[#102448]">
                    {portal.label}
                  </span>
                  <span className="block truncate text-[11px] text-[#526380]">
                    {portal.hint}
                  </span>
                </span>
                <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-[#526380]" />
              </Link>
            ))}
          </div>
        </div>

        {/* Round Status Card */}
        <div
          data-sidebar-item=""
          className="rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] p-3.5 shadow-[-3px_3px_0_rgba(16,36,72,0.14)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#526380]">
              {ADMIN_BRAND.statusCardLabel}
            </span>
            <span className="rounded-full bg-[#DCE6FF] px-2 py-0.5 text-[11px] text-[#102448]">
              第 {round} 轮
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <RoundStatusDialSvg
              status={status}
              className="h-10 w-10 shrink-0"
            />
            <div className="min-w-0">
              <strong className="block text-[16px] leading-tight font-normal text-[#102448]">
                {statusLabel}
              </strong>
              <p className="mt-0.5 mb-0 truncate text-[11.5px] text-[#526380]">
                {statusHint}
              </p>
            </div>
          </div>

          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE6FF]">
              <div
                className="h-full w-full origin-left rounded-full bg-[#3152F4] transition-transform duration-500"
                style={{ transform: `scaleX(${ratio})` }}
              />
            </div>
            <div className="font-code mt-1.5 flex items-center justify-between text-[11px] text-[#526380]">
              <span>已投进度</span>
              <span className="text-[#102448]">
                {submitted} / {denominator} 人
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Logout */}
      <div data-sidebar-item="" className="relative z-10 mt-4 pt-1">
        <button
          type="button"
          onClick={onLogout}
          className="pill-tactile flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 bg-[#FFFFFF] px-4 py-2 text-[14px] text-[#102448]"
        >
          <LogOutIcon className="h-4 w-4 text-[#526380]" />
          <span>{ADMIN_BRAND.logoutLabel}</span>
        </button>
      </div>
    </aside>
  );
}

interface AdminMobileNavDrawerProps extends AdminNavigationProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Mobile / tablet slide-down navigation drawer matching HeaderNav pattern.
 */
export function AdminMobileNavDrawer({
  open,
  onClose,
  status,
  statusLabel,
  statusHint,
  round,
  submitted,
  denominator,
  onLogout,
}: AdminMobileNavDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const drawer = drawerRef.current;
      if (!drawer) return;

      if (prefersReducedMotion()) {
        gsap.set(drawer, {
          autoAlpha: open ? 1 : 0,
          y: 0,
          display: open ? "block" : "none",
        });
        return;
      }

      if (open) {
        gsap.set(drawer, { display: "block" });
        gsap.fromTo(
          drawer,
          { autoAlpha: 0, y: -12 },
          { autoAlpha: 1, y: 0, duration: 0.24, ease: "power2.out" },
        );
      } else {
        gsap.to(drawer, {
          autoAlpha: 0,
          y: -8,
          duration: 0.18,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(drawer, { display: "none" });
          },
        });
      }
    },
    { dependencies: [open] },
  );

  return (
    <div
      id="admin-mobile-nav-drawer"
      ref={drawerRef}
      style={{ display: "none" }}
      className="absolute inset-x-0 top-full z-40 border-t border-[rgba(16,36,72,0.12)] bg-[#FFFFFF] px-4 py-4 shadow-[0_14px_32px_rgba(16,36,72,0.1)] lg:hidden"
    >
      {/* Compact Status Summary */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#102448] bg-[#F5F7FB] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <RoundStatusDialSvg
            status={status}
            className="h-9 w-9 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <strong className="text-[14px] font-normal text-[#102448]">
                {statusLabel}
              </strong>
              <span className="rounded-full bg-[#DCE6FF] px-2 py-0.5 text-[11px] text-[#102448]">
                第 {round} 轮
              </span>
            </div>
            <p className="mt-0.5 mb-0 truncate text-[11.5px] text-[#526380]">
              {statusHint}
            </p>
          </div>
        </div>
        <span className="font-code shrink-0 text-[12px] text-[#102448]">
          {submitted} / {denominator} 人
        </span>
      </div>

      {/* External Portals */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {ADMIN_EXTERNAL_LINKS.map((portal) => (
          <Link
            key={portal.id}
            href={portal.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="pill-tactile flex min-h-11 items-center justify-center gap-1.5 bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#102448] no-underline"
          >
            <ExternalPortalIcon
              id={portal.id}
              className="h-4 w-4 shrink-0 text-[#3152F4]"
            />
            <span>{portal.label}</span>
            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 text-[#526380]" />
          </Link>
        ))}
      </div>

      {/* Logout */}
      <button
        type="button"
        onClick={() => {
          onClose();
          onLogout();
        }}
        className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[rgba(16,36,72,0.18)] bg-[#F5F7FB] px-4 py-2 text-[14px] text-[#102448] transition-colors active:bg-[#DCE6FF]"
      >
        <LogOutIcon className="h-4 w-4 text-[#526380]" />
        <span>{ADMIN_BRAND.logoutLabel}</span>
      </button>
    </div>
  );
}
