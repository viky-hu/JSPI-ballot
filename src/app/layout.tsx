import "cn-fontsource-ding-talk-jin-bu-ti-regular/font.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BRAND_NAME, SCHOOL_NAME } from "@/config/site";
import { OverlayScrollbar } from "@/components/shell/OverlayScrollbar";

export const metadata: Metadata = {
  title: `${BRAND_NAME} · ${SCHOOL_NAME}通用投票平台`,
  description: `${SCHOOL_NAME}学生自制校园通用投票系统，支持学生代表大会、活动评选与公开表决`,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#102448",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
