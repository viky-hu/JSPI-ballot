import "@fontsource-variable/noto-serif-sc/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { BRAND_NAME, PALETTE, SCHOOL_NAME, SITE_THEME } from "@/config/site";
import { OverlayScrollbar } from "@/components/shell/OverlayScrollbar";

export const metadata: Metadata = {
  title: `${BRAND_NAME} · ${SCHOOL_NAME}通用投票平台`,
  description: `${SCHOOL_NAME}学生自制校园通用投票系统，支持学生代表大会、活动评选与公开表决`,
  other: {
    "font-license":
      "本软件使用思源宋体（Noto Serif SC），字体遵循 SIL Open Font License 1.1。",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: PALETTE.primary,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" style={SITE_THEME as CSSProperties}>
      <body>
        {children}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
