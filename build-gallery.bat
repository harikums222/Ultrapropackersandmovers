@echo off
title Ultra Pro - Gallery Builder
cd /d "%~dp0"

echo ==============================================
echo   Ultra Pro Packers - Updating Gallery
echo ==============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found in your system PATH!
    echo Please ensure Node.js is installed.
    echo.
    pause
    exit /b 1
)

node scripts/build-gallery.js
echo.
echo ==============================================
echo   Done! Gallery updated successfully.
echo ==============================================
echo.
pause
