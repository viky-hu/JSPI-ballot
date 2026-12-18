#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "请使用 sudo 运行：sudo bash deploy/install-ubuntu.sh http://公网IP:3000"
  exit 1
fi

if [[ $# -lt 1 ]]; then
  echo "用法：sudo bash deploy/install-ubuntu.sh http://公网IP:3000"
  exit 1
fi

PUBLIC_URL="${1%/}"
if [[ ! "${PUBLIC_URL}" =~ ^https?:// ]]; then
  echo "公网地址必须以 http:// 或 https:// 开头，例如：http://123.56.78.90:3000"
  exit 1
fi

APP_DIR="/opt/voting-tool"
APP_USER="votingtool"
SERVICE_NAME="voting-tool"
SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "[1/5] 安装 Node.js 运行环境..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y nodejs ca-certificates

NODE_PATH="$(command -v node || true)"
if [[ -z "${NODE_PATH}" ]]; then
  echo "Node.js 安装失败，请先确认 apt 软件源可用。"
  exit 1
fi

NODE_MAJOR="$("${NODE_PATH}" -p "Number(process.versions.node.split('.')[0])")"
if [[ "${NODE_MAJOR}" -lt 18 ]]; then
  echo "当前 Node.js 版本为 $("${NODE_PATH}" --version)，请安装 Node.js 18 或更高版本后重试。"
  exit 1
fi

echo "[2/5] 创建运行用户与程序目录..."
if ! id -u "${APP_USER}" >/dev/null 2>&1; then
  useradd --system --home-dir "${APP_DIR}" --shell /usr/sbin/nologin "${APP_USER}"
fi
install -d -m 755 "${APP_DIR}"
if [[ "${SOURCE_DIR}" != "${APP_DIR}" ]]; then
  cp -a "${SOURCE_DIR}/server.js" "${APP_DIR}/server.js"
  cp -a "${SOURCE_DIR}/package.json" "${APP_DIR}/package.json"
  cp -a "${SOURCE_DIR}/THIRD_PARTY_NOTICES.md" "${APP_DIR}/THIRD_PARTY_NOTICES.md"
  rm -rf "${APP_DIR}/public"
  cp -a "${SOURCE_DIR}/public" "${APP_DIR}/public"
  cp -a "${SOURCE_DIR}/deploy" "${APP_DIR}/deploy"
fi
install -d -m 750 "${APP_DIR}/data"
chown -R root:root "${APP_DIR}"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}/data"

echo "[3/5] 写入 systemd 开机自启动服务..."
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Campus Voting Tool
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=PUBLIC_URL=${PUBLIC_URL}
ExecStart=${NODE_PATH} ${APP_DIR}/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

echo "[4/5] 启动并设置开机自启..."
systemctl daemon-reload
systemctl enable "${SERVICE_NAME}"
systemctl restart "${SERVICE_NAME}"
sleep 1
systemctl --no-pager --full status "${SERVICE_NAME}" || true

echo "[5/5] 尝试放行本机防火墙端口 3000..."
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow 3000/tcp >/dev/null
  echo "已执行 ufw allow 3000/tcp"
else
  echo "未检测到已启用的 ufw，请在云服务器安全组中放行 TCP 3000。"
fi

echo
echo "============================================================"
echo "部署完成"
echo "代表投票入口：${PUBLIC_URL}/"
echo "大屏展示页面：${PUBLIC_URL}/screen"
echo "管理后台地址：${PUBLIC_URL}/admin"
echo
echo "管理员初始密码保存在："
echo "${APP_DIR}/data/admin-password.txt"
echo "查看命令：sudo cat ${APP_DIR}/data/admin-password.txt"
echo
echo "请确认云服务器安全组已放行入站 TCP 3000。"
echo "更新程序时重新运行本脚本即可，data 目录中的选票不会被覆盖。"
echo "============================================================"
