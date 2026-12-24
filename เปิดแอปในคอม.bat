@echo off
chcp 65001 >nul
title นัดหมอป๊า — Local Server
cd /d "%~dp0"
echo กำลังเปิดแอป นัดหมอป๊า ...
start "" cmd /c "timeout /t 2 >nul && start http://localhost:3000"
set NODE_ENV=production
node dist-server\server.mjs
pause
