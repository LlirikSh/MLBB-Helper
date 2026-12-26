@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 from https://nodejs.org/ & pause & exit /b 1)
node sync.mjs && node test.mjs && node build.mjs && node publish.mjs && echo Ready: MLBB-Helper.html
pause
