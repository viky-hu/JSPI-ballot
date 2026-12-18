import type { NextRequest } from "next/server";
import {
  computeFrontendVoteUrls,
  createSseVoteUrlTransform,
  getBackendBaseUrl,
  rewriteVoteUrlsInObject,
} from "@/lib/voting-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_GET = new Set([
  "public",
  "screen/state",
  "screen/events",
  "admin/session",
  "admin/state",
  "admin/events",
  "admin/export/summary.csv",
  "admin/export/ballots.csv",
]);

const ALLOWED_POST = new Set([
  "vote/check",
  "vote/submit",
  "admin/login",
  "admin/logout",
  "admin/codes/generate",
  "admin/open",
  "admin/close",
  "admin/reset",
]);

const SSE_ROUTES = new Set(["screen/events", "admin/events"]);
const CSV_ROUTES = new Set([
  "admin/export/summary.csv",
  "admin/export/ballots.csv",
]);

function jsonError(status: number, code: string, message: string): Response {
  return Response.json(
    { ok: false, code, message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

function appendUpstreamCookies(upstream: Response, headers: Headers): void {
  const getSetCookie = (
    upstream.headers as Headers & { getSetCookie?: () => string[] }
  ).getSetCookie;
  if (typeof getSetCookie === "function") {
    for (const cookie of getSetCookie.call(upstream.headers)) {
      headers.append("Set-Cookie", cookie);
    }
    return;
  }
  const single = upstream.headers.get("set-cookie");
  if (single) {
    headers.set("Set-Cookie", single);
  }
}

async function proxyRequest(
  request: NextRequest,
  pathSegments: string[],
  method: "GET" | "POST",
): Promise<Response> {
  const routeKey = pathSegments.join("/");
  const allowedSet = method === "GET" ? ALLOWED_GET : ALLOWED_POST;
  if (!allowedSet.has(routeKey)) {
    return jsonError(404, "NOT_FOUND", "接口不存在");
  }

  if (method === "POST") {
    const origin = request.headers.get("origin");
    const expectedHost =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (origin && expectedHost) {
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {
        return jsonError(403, "BAD_ORIGIN", "请求来源不正确");
      }
      if (originHost !== expectedHost) {
        return jsonError(403, "BAD_ORIGIN", "请求来源不正确");
      }
    }
  }

  const targetUrl = `${getBackendBaseUrl()}/api/${routeKey}${request.nextUrl.search}`;
  const forwardHeaders = new Headers();
  const cookie = request.headers.get("cookie");
  if (cookie) forwardHeaders.set("cookie", cookie);
  const contentType = request.headers.get("content-type");
  if (contentType) forwardHeaders.set("content-type", contentType);
  const accept = request.headers.get("accept");
  if (accept) forwardHeaders.set("accept", accept);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) forwardHeaders.set("x-forwarded-proto", forwardedProto);

  let body: string | undefined;
  if (method === "POST") {
    body = await request.text();
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body,
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return jsonError(
      503,
      "BACKEND_UNAVAILABLE",
      "投票后端服务未启动或暂时无法连接，请确认服务正在运行",
    );
  }

  const voteUrls = computeFrontendVoteUrls(request);

  if (SSE_ROUTES.has(routeKey) && upstream.ok && upstream.body) {
    const sseHeaders = new Headers({
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    appendUpstreamCookies(upstream, sseHeaders);
    const transformed = upstream.body.pipeThrough(
      createSseVoteUrlTransform(voteUrls),
    );
    return new Response(transformed, {
      status: upstream.status,
      headers: sseHeaders,
    });
  }

  if (CSV_ROUTES.has(routeKey) && upstream.ok) {
    const csvHeaders = new Headers({
      "Content-Type":
        upstream.headers.get("content-type") || "text/csv; charset=utf-8",
      "Cache-Control": "no-store",
    });
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) csvHeaders.set("Content-Disposition", disposition);
    appendUpstreamCookies(upstream, csvHeaders);
    const csvBuffer = await upstream.arrayBuffer();
    return new Response(csvBuffer, {
      status: upstream.status,
      headers: csvHeaders,
    });
  }

  const responseHeaders = new Headers({
    "Content-Type":
      upstream.headers.get("content-type") || "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  appendUpstreamCookies(upstream, responseHeaders);

  const rawText = await upstream.text();
  if (
    responseHeaders.get("Content-Type")?.includes("application/json") &&
    rawText
  ) {
    try {
      const parsed = JSON.parse(rawText) as unknown;
      const rewritten = rewriteVoteUrlsInObject(parsed, voteUrls);
      return new Response(JSON.stringify(rewritten), {
        status: upstream.status,
        headers: responseHeaders,
      });
    } catch {
      return new Response(rawText, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }
  }

  return new Response(rawText, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;
  return proxyRequest(request, path, "GET");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;
  return proxyRequest(request, path, "POST");
}
