export type NavItemTint = "rose" | "rose-soft" | "paper" | "brand";

export interface NavItemConfig {
  id: string;
  label: string;
  tint: NavItemTint;
  href?: string;
}

export const PALETTE = {
  ink: "#2C2928",
  muted: "#625C58",
  surface: "#F8F7F5",
  paper: "#FFFFFF",
  brand: "#B83C31",
  primary: "#9D1D23",
  "primary-button": "#A6262B",
  "primary-hover": "#760E17",
  "primary-shadow": "#4C1117",
  "vermillion-soft": "#F8E5DF",
  rose: "#F4E1DE",
  "rose-soft": "#FAEEEB",
  "on-dark": "#F1CFCA",
  "screen-base": "#2C2221",
  "screen-raised": "#3D2B28",
  "ceremony-gold": "#F7EAC0",
  success: "#236849",
  "success-soft": "#E7F4EC",
  "success-on-dark": "#91D5AB",
  danger: "#A12632",
  "danger-soft": "#FCEDEF",
  "danger-strong": "#F5DFE2",
  "danger-deep": "#741922",
  "warning-border": "#D9A43C",
  "warning-on-dark": "#FDE68A",
} as const;

export const SITE_THEME = Object.fromEntries(
  Object.entries(PALETTE).map(([name, color]) => [`--site-${name}`, color]),
);

export const BRAND_NAME = "苏警众选";
export const SCHOOL_NAME = "江苏警官学院";
export const EYEBROW_TEXT = "你好，苏警众选 · 江苏警官学院";

export const HERO_HEADLINE_LINES = [
  `${BRAND_NAME}，`,
  "让每一次校园投票",
  "掷地有声。",
] as const;

export const HERO_SUBCOPY = "实名核验，匿名计票；全程公开，实时可查。";

export const NAV_LEFT_ITEMS: readonly NavItemConfig[] = [
  { id: "vote", label: "进入投票", tint: "rose", href: "/vote" },
  { id: "guide", label: "投票说明", tint: "rose-soft" },
];

export const NAV_RIGHT_ITEMS: readonly NavItemConfig[] = [
  { id: "screen", label: "会场大屏", tint: "paper", href: "/screen" },
  { id: "admin", label: "管理后台", tint: "brand", href: "/admin" },
];

export const HERO_CTAS = {
  primary: {
    id: "vote",
    label: "进入投票通道",
  },
  secondary: {
    id: "code",
    label: "输入投票码",
    badge: "一码一票",
  },
} as const;

export const HERO_PILLARS = [
  { id: "verify", label: "实名核验匿名计票" },
  { id: "universal", label: "全校活动一网通用" },
] as const;

export const SHELL_NOTICES: Record<string, string> = {
  vote: "正在前往代表投票通道…",
  screen: "正在前往会场大屏展示页…",
  admin: "正在前往选举管理后台…",
};

export interface AdminExternalLinkConfig {
  id: "screen" | "vote";
  label: string;
  hint: string;
  href: string;
}

export const ADMIN_BRAND = {
  subtitle: "选举管理后台",
  portalGroupLabel: "场外窗口",
  statusCardLabel: "当前场次状态",
  logoutLabel: "退出管理后台",
} as const;

export const ADMIN_EXTERNAL_LINKS: readonly AdminExternalLinkConfig[] = [
  { id: "screen", label: "会场大屏", hint: "投影实时进度", href: "/screen" },
  { id: "vote", label: "代表投票页", hint: "手机端入口", href: "/vote" },
] as const;
