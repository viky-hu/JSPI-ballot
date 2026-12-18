import os from "node:os";
import type { ScreenState } from "./voting-types";

export function getBackendBaseUrl(): string {
  const raw = process.env.VOTING_BACKEND_URL || "http://127.0.0.1:3001";
  return raw.replace(/\/+$/, "");
}

const VIRTUAL_IFACE_PATTERN =
  /vpn|clash|mihomo|meta|wintun|utun|tun\d|tap|vethernet|hyper-v|wsl|vmware|virtualbox|vbox|docker|zerotier|tailscale|hamachi|loopback|teredo/i;
const PHYSICAL_IFACE_PATTERN = /wlan|wi-fi|wifi|ethernet|以太网|en0|eth0/i;

function isVirtualOrVpnInterface(
  name: string,
  address: string,
  mac?: string,
): boolean {
  if (address.startsWith("169.254.")) return true;
  if (address.startsWith("198.18.") || address.startsWith("198.19.")) {
    return true;
  }
  const parts = address.split(".").map(Number);
  if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) {
    return true;
  }
  if (!mac || mac === "00:00:00:00:00:00") return true;
  if (VIRTUAL_IFACE_PATTERN.test(name)) return true;
  return false;
}

export function computeFrontendVoteUrlsFromHeaders(
  hdrs: Pick<Headers, "get">,
): string[] {
  const configured = String(process.env.PUBLIC_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (configured) return [configured];

  const forwardedHost = hdrs.get("x-forwarded-host");
  const hostHeader = (forwardedHost || hdrs.get("host") || "").trim();
  const forwardedProto = (hdrs.get("x-forwarded-proto") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();

  let hostname = "";
  let port = process.env.PORT || "3000";

  if (hostHeader) {
    try {
      const parsed = new URL(`http://${hostHeader}`);
      hostname = parsed.hostname;
      if (parsed.port) port = parsed.port;
    } catch {
      hostname = hostHeader.split(":")[0] || "";
    }
  }

  if (
    forwardedProto === "https" &&
    hostname &&
    !/^(localhost|127\.0\.0\.1)$/i.test(hostname)
  ) {
    return [`https://${hostHeader}`];
  }

  const preferred: string[] = [];
  const fallback: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family !== "IPv4" || entry.internal) continue;
      if (isVirtualOrVpnInterface(name, entry.address, entry.mac)) continue;
      const url = `http://${entry.address}:${port}`;
      if (PHYSICAL_IFACE_PATTERN.test(name)) {
        preferred.push(url);
      } else {
        fallback.push(url);
      }
    }
  }

  const deduped = [...new Set([...preferred, ...fallback])];
  return deduped.length > 0 ? deduped : [`http://localhost:${port}`];
}

export function computeFrontendVoteUrls(req: Request): string[] {
  return computeFrontendVoteUrlsFromHeaders(req.headers);
}

export async function fetchInitialScreenState(
  hdrs: Pick<Headers, "get">,
): Promise<ScreenState | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(`${getBackendBaseUrl()}/api/screen/state`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const parsed = (await response.json()) as ScreenState;
    if (!parsed || !parsed.ok) return null;
    const urls = computeFrontendVoteUrlsFromHeaders(hdrs);
    return rewriteVoteUrlsInObject(parsed, urls);
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function rewriteVoteUrlsInObject<T>(payload: T, urls: string[]): T {
  if (
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    Array.isArray((payload as Record<string, unknown>).voteUrls)
  ) {
    return {
      ...(payload as Record<string, unknown>),
      voteUrls: urls,
    } as T;
  }
  return payload;
}

export function createSseVoteUrlTransform(
  urls: string[],
): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const processFrame = (frame: string): string => {
    const lines = frame.split(/\r?\n/);
    const rewritten = lines.map((line) => {
      if (!line.startsWith("data:")) return line;
      const rawJson = line.slice(5).trim();
      if (!rawJson) return line;
      try {
        const parsed = JSON.parse(rawJson) as unknown;
        const updated = rewriteVoteUrlsInObject(parsed, urls);
        return `data: ${JSON.stringify(updated)}`;
      } catch {
        return line;
      }
    });
    return `${rewritten.join("\n")}\n\n`;
  };

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      let separatorIndex = buffer.indexOf("\n\n");
      while (separatorIndex !== -1) {
        const frame = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);
        controller.enqueue(encoder.encode(processFrame(frame)));
        separatorIndex = buffer.indexOf("\n\n");
      }
    },
    flush(controller) {
      buffer += decoder.decode();
      if (buffer.trim()) {
        controller.enqueue(encoder.encode(processFrame(buffer)));
      }
    },
  });
}
