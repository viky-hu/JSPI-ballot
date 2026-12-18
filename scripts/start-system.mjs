import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const BACKEND_DIR = path.join(ROOT, "投票工具-当前成果源码", "voting-tool");
const BACKEND_ENTRY = path.join(BACKEND_DIR, "server.js");
const NEXT_CLI = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");

const isDev = process.argv.includes("--dev");
const openBrowser =
  process.argv.includes("--open") || process.env.OPEN_BROWSER === "1";

const frontendPort = Number(process.env.PORT || 3000);
const backendPort = Number(process.env.BACKEND_PORT || 3001);
const frontendHost = process.env.FRONTEND_HOST || "0.0.0.0";
const backendBaseUrl = `http://127.0.0.1:${backendPort}`;

const VIRTUAL_IFACE_PATTERN =
  /vpn|clash|mihomo|meta|wintun|utun|tun\d|tap|vethernet|hyper-v|wsl|vmware|virtualbox|vbox|docker|zerotier|tailscale|hamachi|loopback|teredo/i;
const PHYSICAL_IFACE_PATTERN = /wlan|wi-fi|wifi|ethernet|以太网|en0|eth0/i;

function isVirtualOrVpnInterface(name, address, mac) {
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

function getLanUrls(port) {
  const preferred = [];
  const fallback = [];
  for (const [name, entries] of Object.entries(os.networkInterfaces())) {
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
  const unique = [...new Set([...preferred, ...fallback])];
  return unique.length > 0 ? unique : [`http://localhost:${port}`];
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) return;
    } catch {
      // 等待服务启动
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`等待服务就绪超时：${url}`);
}

function runSyncCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      stdio: "inherit",
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`命令退出码 ${code}: ${args.join(" ")}`));
    });
    child.on("error", reject);
  });
}

async function main() {
  if (!fs.existsSync(BACKEND_ENTRY)) {
    throw new Error(`未找到投票后端入口：${BACKEND_ENTRY}`);
  }
  if (!fs.existsSync(NEXT_CLI)) {
    throw new Error(`未找到 Next.js CLI：${NEXT_CLI}，请先执行 pnpm install`);
  }

  if (!isDev && !fs.existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
    console.log("[苏警众选] 首次启动，正在构建前端生产包…");
    await runSyncCommand(process.execPath, [NEXT_CLI, "build"]);
  }

  console.log(`[苏警众选] 正在启动内部投票服务 (${backendBaseUrl})…`);
  const backendChild = spawn(process.execPath, [BACKEND_ENTRY], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(backendPort),
    },
    stdio: "inherit",
  });

  let nextChild = null;
  let stopping = false;

  const shutdown = (exitCode = 0) => {
    if (stopping) return;
    stopping = true;
    if (nextChild && !nextChild.killed) nextChild.kill("SIGTERM");
    if (backendChild && !backendChild.killed) backendChild.kill("SIGTERM");
    setTimeout(() => process.exit(exitCode), 300);
  };

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));

  backendChild.on("exit", (code) => {
    if (!stopping) {
      console.error(`[苏警众选] 内部投票服务已退出 (code=${code ?? "null"})`);
      shutdown(code || 1);
    }
  });

  await waitForHttp(`${backendBaseUrl}/api/public`, 15_000);

  const nextArgs = [
    NEXT_CLI,
    isDev ? "dev" : "start",
    "-H",
    frontendHost,
    "-p",
    String(frontendPort),
  ];

  console.log(
    `[苏警众选] 正在启动前端服务 (${isDev ? "开发模式" : "生产模式"} :${frontendPort})…`,
  );
  nextChild = spawn(process.execPath, nextArgs, {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(frontendPort),
      VOTING_BACKEND_URL: backendBaseUrl,
    },
    stdio: "inherit",
  });

  nextChild.on("exit", (code) => {
    if (!stopping) {
      console.error(`[苏警众选] 前端服务已退出 (code=${code ?? "null"})`);
      shutdown(code || 1);
    }
  });

  await waitForHttp(`http://127.0.0.1:${frontendPort}/api/public`, 30_000);

  const configuredPublicUrl = String(process.env.PUBLIC_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const lanUrls = getLanUrls(frontendPort);
  const mainUrl = configuredPublicUrl || lanUrls[0];
  const passwordFile = path.join(
    process.env.VOTE_DATA_DIR || path.join(BACKEND_DIR, "data"),
    "admin-password.txt",
  );

  console.log("");
  console.log("============================================================");
  console.log("  苏警众选 · 江苏警官学院通用投票系统已就绪");
  console.log("============================================================");
  console.log("");
  console.log(`  平台首页（大屏扫码入口）：${mainUrl}/`);
  console.log(`  代表投票通道：          ${mainUrl}/vote`);
  console.log(`  会场大屏展示：          ${mainUrl}/screen`);
  console.log(`  选举管理后台：          ${mainUrl}/admin`);
  if (!configuredPublicUrl && lanUrls.length > 1) {
    console.log("");
    console.log("  其他可用局域网地址：");
    for (const extra of lanUrls.slice(1)) console.log(`  - ${extra}/`);
  }
  console.log("");
  console.log(`  本机管理后台：http://localhost:${frontendPort}/admin`);
  console.log(`  管理员密码文件：${passwordFile}`);
  console.log("  请勿将密码文件投到大屏或发给无关人员。按 Ctrl+C 可停止服务。");
  console.log("============================================================");
  console.log("");

  if (openBrowser && process.platform === "win32") {
    const opener = spawn(
      "cmd",
      ["/c", "start", "", `http://localhost:${frontendPort}/admin`],
      {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      },
    );
    opener.unref();
  }
}

main().catch((error) => {
  console.error("[苏警众选] 启动失败：", error.message || error);
  process.exit(1);
});
