import type { Metadata } from "next";
import { BRAND_NAME, SCHOOL_NAME } from "@/config/site";
import { VoterExperience } from "@/components/vote/VoterExperience";

export const metadata: Metadata = {
  title: `线上选票 · ${BRAND_NAME}`,
  description: `${SCHOOL_NAME}代表匿名投票入口，支持一次性投票码核验与双选票并行提交`,
};

export default function VotePage() {
  return <VoterExperience />;
}
