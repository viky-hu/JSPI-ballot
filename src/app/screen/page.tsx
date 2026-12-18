import type { Metadata } from "next";
import { headers } from "next/headers";
import { BRAND_NAME, SCHOOL_NAME } from "@/config/site";
import { fetchInitialScreenState } from "@/lib/voting-backend";
import { ScreenDisplay } from "@/components/screen/ScreenDisplay";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `会场大屏 · ${BRAND_NAME}`,
  description: `${SCHOOL_NAME}选举会场实时投屏，支持二维码展示、投票进度同步与最终计票公示`,
};

export default async function ScreenPage() {
  const hdrs = await headers();
  const initialState = await fetchInitialScreenState(hdrs);
  return <ScreenDisplay initialState={initialState} />;
}
