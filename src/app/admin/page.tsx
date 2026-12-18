import type { Metadata } from "next";
import { BRAND_NAME, SCHOOL_NAME } from "@/config/site";
import { AdminConsole } from "@/components/admin/AdminConsole";

export const metadata: Metadata = {
  title: `管理后台 · ${BRAND_NAME}`,
  description: `${SCHOOL_NAME}选举管理后台，支持一次性投票码生成、投票流程控制、实时计票与数据导出`,
};

export default function AdminPage() {
  return <AdminConsole />;
}
