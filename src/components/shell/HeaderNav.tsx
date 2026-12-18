"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  BRAND_NAME,
  NAV_LEFT_ITEMS,
  NAV_RIGHT_ITEMS,
  type NavItemConfig,
  type NavItemTint,
} from "@/config/site";
import { MascotBadgeSvg } from "@/components/svg/BallotGlyphs";
import { MenuToggleIcon, ReplayIcon } from "@/components/svg/UiIcons";

interface HeaderNavProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onSelectAction: (id: string) => void;
  onReplayIntro: () => void;
  introActive: boolean;
}

const NAV_TINT_CLASSES: Record<NavItemTint, string> = {
  rose: "bg-rose text-ink",
  "rose-soft": "bg-rose-soft text-ink",
  paper: "bg-paper text-ink",
  brand: "bg-brand text-paper",
};

function NavButton({
  item,
  onSelect,
}: {
  item: NavItemConfig;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={`button-raised min-h-11 cursor-pointer px-5 py-2 text-[15px] leading-none tracking-[0.02em] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${NAV_TINT_CLASSES[item.tint]}`}
    >
      {item.label}
    </button>
  );
}

export function HeaderNav({
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onSelectAction,
  onReplayIntro,
  introActive,
}: HeaderNavProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const drawer = drawerRef.current;
      if (!drawer) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(drawer, {
          autoAlpha: menuOpen ? 1 : 0,
          y: 0,
          display: menuOpen ? "block" : "none",
        });
        return;
      }

      if (menuOpen) {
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
    { dependencies: [menuOpen] },
  );

  const allItems = [...NAV_LEFT_ITEMS, ...NAV_RIGHT_ITEMS];

  return (
    <header
      data-header-reveal=""
      className="relative z-30 w-full shrink-0 border-b border-ink/14 bg-surface/92 backdrop-blur-md"
    >
      {/* Desktop Header */}
      <div className="mx-auto hidden h-20 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-6 md:grid lg:px-10">
        <nav
          aria-label="主导航左侧"
          className="flex items-center justify-start gap-3"
        >
          {NAV_LEFT_ITEMS.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              onSelect={onSelectAction}
            />
          ))}
        </nav>

        <button
          type="button"
          onClick={onReplayIntro}
          disabled={introActive}
          title="点击重播入场动画"
          aria-label={`${BRAND_NAME}，点击重播入场动画`}
          className="button-raised group relative flex h-12 min-w-12 cursor-pointer items-center justify-center gap-2 bg-paper px-3.5 text-ink disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <MascotBadgeSvg className="h-7 w-6 shrink-0" />
          <span className="text-[16px] leading-none tracking-[0.04em]">
            {BRAND_NAME}
          </span>
        </button>

        <nav
          aria-label="主导航右侧"
          className="flex items-center justify-end gap-3"
        >
          {NAV_RIGHT_ITEMS.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              onSelect={onSelectAction}
            />
          ))}
        </nav>
      </div>

      {/* Mobile Header */}
      <div className="flex h-[68px] items-center justify-between px-4 md:hidden">
        <button
          type="button"
          onClick={() => {
            onCloseMenu();
            onReplayIntro();
          }}
          disabled={introActive}
          aria-label={`${BRAND_NAME}，点击重播入场动画`}
          className="button-raised flex h-11 cursor-pointer items-center gap-2 bg-paper px-3.5 text-ink disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <MascotBadgeSvg className="h-6 w-5 shrink-0" />
          <span className="text-[15px] leading-none tracking-[0.03em]">
            {BRAND_NAME}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
          className="button-raised flex h-11 w-11 cursor-pointer items-center justify-center bg-rose text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <MenuToggleIcon open={menuOpen} className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Slide-Down Drawer */}
      <div
        id="mobile-nav-drawer"
        ref={drawerRef}
        style={{ display: "none" }}
        className="absolute inset-x-0 top-full z-40 border-t border-ink/12 bg-paper px-4 py-4 shadow-[0_14px_32px_color-mix(in_srgb,var(--site-ink)_10%,transparent)] md:hidden"
      >
        <div className="grid grid-cols-2 gap-3">
          {allItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onCloseMenu();
                onSelectAction(item.id);
              }}
              className={`button-raised flex min-h-11 cursor-pointer items-center justify-center px-4 py-2.5 text-[15px] leading-none ${NAV_TINT_CLASSES[item.tint]}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            onCloseMenu();
            onReplayIntro();
          }}
          disabled={introActive}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border border-ink/18 bg-surface px-4 py-2 text-[14px] text-ink transition-colors active:bg-rose"
        >
          <ReplayIcon className="h-4 w-4 text-brand" />
          <span>重播开场动画</span>
        </button>
      </div>
    </header>
  );
}
