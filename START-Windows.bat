@echo off
REM MechaLens - HCI HA3, Group F.
REM AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): one-click start script for Windows.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Please install it from https://nodejs.org and run this file again.
  start https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing (only needed the first time^)...
  call npm install
)
echo Starting MechaLens - the browser opens automatically. Close this window to stop.
call npm run dev -- --open
pause
REM End of AI-generated code
