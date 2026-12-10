@echo off
title Local Wi-Fi Drop Server
cd /d "%~dp0localdrop-server"

if not exist "node_modules" (
  echo First-time setup - Installing server dependencies...
  call npm install
)

start "" "http://localhost:5050"
npm start
pause