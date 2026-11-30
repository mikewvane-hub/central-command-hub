@echo off
title Antigravity Fleet Tunnel Manager
cd /d "c:\Users\micha\OneDrive\Desktop\ANTIGRAVITY PROJECTS\Central Command Hub"

echo Checking if Fleet Tunnel Manager is already running...
tasklist /fi "imagename eq node.exe" /v 2>nul | findstr /i "fleet_tunnels.cjs" >nul 2>&1
if %errorlevel% equ 0 (
    echo Fleet Tunnel Manager is already running.
    exit /b 0
)

echo Starting Fleet Tunnel Manager (Central Hub 4000 + Daily Satellite 3001)...
node scripts\fleet_tunnels.cjs
