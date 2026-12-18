@echo off
chcp 65001 >nul
title 苏警众选 · 江苏警官学院通用投票系统
cd /d "%~dp0"

where node >nul 2>nul
if not errorlevel 1 (
  node scripts\start-system.mjs --open
  goto ended
)

set "CODEX_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1215-218-0_26.1215.218.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if exist "%CODEX_NODE%" (
  "%CODEX_NODE%" scripts\start-system.mjs --open
  goto ended
)

echo.
echo 未检测到 Node.js 20 或以上版本，请先安装 Node.js。
echo.

:ended
if errorlevel 1 pause
