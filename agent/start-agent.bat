@echo off
REM TickIT Agent Startup Script
REM Double-click this file to start the agent

echo ========================================
echo   TickIT Mini-Agent Startup
echo ========================================
echo.

REM Navigate to agent directory
cd /d "%~dp0"

REM Get computer name as default device ID
for /f "tokens=*" %%i in ('hostname') do set COMPUTER_NAME=%%i

REM Set default values
set TICKIT_DEVICE_ID=%COMPUTER_NAME%
set TICKIT_SERVER_URL=http://localhost:3000

echo Device ID: %TICKIT_DEVICE_ID%
echo Server URL: %TICKIT_SERVER_URL%
echo.
echo Starting agent...
echo Press Ctrl+C to stop the agent
echo.

REM Run the agent
node tickit-agent.js

pause

