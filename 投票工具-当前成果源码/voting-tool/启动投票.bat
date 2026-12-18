@echo off
chcp 65001 >nul
title Campus Voting Tool
cd /d "%~dp0"

where node >nul 2>nul
if not errorlevel 1 (
  node server.js --open
  goto ended
)

set "CODEX_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1215-218-0_26.1215.218.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if exist "%CODEX_NODE%" (
  "%CODEX_NODE%" server.js --open
  goto ended
)

echo.
echo Node.js was not found. Please install Node.js 20 or later.
echo.

:ended
if errorlevel 1 pause
