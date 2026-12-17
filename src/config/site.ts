export type NavItemTint = "ice" | "sky" | "paper" | "blue";

export interface NavItemConfig {
  id: string;
  label: string;
  tint: NavItemTint;
}

export const PALETTE = {
  navy: "#102448",
  navyDeep: "#0B1933",
  surface: "#F5F7FB",
  paper: "#FFFFFF",
  csyBlue: "#3152F4",
  cobalt: "#2764B5",
  iceBlue: "#DCE6FF",
  skyTint: "#E9F0FF",
  muted: "#526380",
} as const;

export const BRAND_NAME = "苏警众选";
export const SCHOOL_NAME = "江苏警官学院";
export const EYEBROW_TEXT = "你好，苏警众选 · 江苏警官学院";

export const HERO_HEADLINE_LINES = [
  "公开透明，",
  "让每一次校园选择",
  "掷地有声。",
] as const;

export const HERO_SUBCOPY =
  "适用于学生代表大会、十佳评选、社团议事与各类公开表决的校园通用投票平台";

export const NAV_LEFT_ITEMS: readonly NavItemConfig[] = [
  { id: "events", label: "当前活动", tint: "ice" },
  { id: "guide", label: "投票说明", tint: "sky" },
];

export const NAV_RIGHT_ITEMS: readonly NavItemConfig[] = [
  { id: "archive", label: "历史公示", tint: "paper" },
  { id: "create", label: "发起投票", tint: "blue" },
];

export const HERO_CTAS = {
  primary: {
    id: "hall",
    label: "进入投票大厅",
  },
  secondary: {
    id: "code",
    label: "输入活动口令",
    badge: "通用口令",
  },
} as const;

export const HERO_PILLARS = [
  { id: "verify", label: "实名核验匿名计票" },
  { id: "universal", label: "全校活动一网通用" },
  { id: "responsive", label: "手机电脑无感适配" },
] as const;

export const SHELL_NOTICES: Record<string, string> = {
  events: "当前为「苏警众选」初始主页面外壳，活动列表模块将在后续接入。",
  guide: "当前为「苏警众选」初始主页面外壳，投票规则与操作指引将在后续接入。",
  archive: "当前为「苏警众选」初始主页面外壳，往期公示归档模块将在后续接入。",
  create: "当前为「苏警众选」初始主页面外壳，管理员发起投票功能将在后续接入。",
  hall: "当前为「苏警众选」初始主页面外壳，投票大厅业务页面将在下一阶段开放。",
  code: "当前为「苏警众选」初始主页面外壳，活动口令直达通道将在下一阶段开放。",
};
