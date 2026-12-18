@echo off
chcp 65001 >nul
title Reset Voting Tool Admin Password
cd /d "%~dp0"

where node >nul 2>nul
if not errorlevel 1 (
  node server.js --reset-admin-password
  goto ended
)

set "CODEX_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1215-218-0_26.1215.218.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if exist "%CODEX_NODE%" (
  "%CODEX_NODE%" server.js --reset-admin-password
  goto ended
)

echo Node.js was not found.

:ended
echo.
pause
