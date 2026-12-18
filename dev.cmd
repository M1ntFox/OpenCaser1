@echo off
chcp 65001 >nul
title OpenCaser - local game
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js not found. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
if not exist "tools\dev\node_modules\@electric-sql\pglite" (
  echo First run: installing the local database, about a minute...
  pushd tools\dev
  call npm install --no-audit --no-fund || (popd & pause & exit /b 1)
  popd
)
node tools\dev\server.mjs --open
pause
