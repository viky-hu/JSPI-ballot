import type { ApiErrorPayload } from "./voting-types";

export const CODE_PATTERN = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;
export const PREFILL_SESSION_KEY = "sujing_prefill_vote_v1";

export class VotingApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "REQUEST_ERROR", status = 0) {
    super(message);
    this.name = "VotingApiError";
    this.code = code;
    this.status = status;
  }
}

export async function requestVotingJson<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new VotingApiError(
      "网络连接中断，请检查网络后重试",
      "NETWORK_ERROR",
      0,
    );
  }

  let payload: (T & { ok?: boolean }) | ApiErrorPayload | null = null;
  try {
    payload = (await response.json()) as
      | (T & { ok?: boolean })
      | ApiErrorPayload;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.ok === false) {
    const errPayload = payload as ApiErrorPayload | null;
    throw new VotingApiError(
      errPayload?.message || "请求未能完成，请稍后重试",
      errPayload?.code || `HTTP_${response.status}`,
      response.status,
    );
  }

  return payload as T;
}

export function cleanVoteCode(value: string): string {
  return String(value || "")
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function formatVoteCode(value: string): string {
  const clean = cleanVoteCode(value).slice(0, 10);
  return clean.length > 5 ? `${clean.slice(0, 5)}-${clean.slice(5)}` : clean;
}

export function flattenWriteInName(value: string): string {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ");
}

export function generateSubmissionId(): string {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export function formatZhDateTime(
  iso: string | null | undefined,
  withSeconds = false,
): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: false,
  }).format(date);
}

export function chooseDisplayVoteUrl(voteUrls: readonly string[] | undefined): string {
  const urls = Array.isArray(voteUrls) ? voteUrls.filter(Boolean) : [];
  if (typeof window === "undefined") {
    return (urls[0] || "http://localhost:3000").replace(/\/+$/, "");
  }
  const currentOrigin = window.location.origin.replace(/\/+$/, "");
  if (
    window.location.protocol === "https:" &&
    !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
  ) {
    return currentOrigin;
  }
  if (urls.some((item) => item.replace(/\/+$/, "") === currentOrigin)) {
    return currentOrigin;
  }
  if (urls.length > 0) {
    return urls[0].replace(/\/+$/, "");
  }
  return currentOrigin;
}
