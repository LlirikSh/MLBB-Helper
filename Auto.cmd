@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 from https://nodejs.org/ & pause & exit /b 1)
node auto.mjs
pause
