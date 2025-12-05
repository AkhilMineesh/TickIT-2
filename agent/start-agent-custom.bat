@echo off
REM TickIT Agent Startup Script (Custom Configuration)
REM Double-click this file to start the agent with custom settings

echo ========================================
echo   TickIT Mini-Agent Startup (Custom)
echo ========================================
echo.

REM Navigate to agent directory
cd /d "%~dp0"

REM Get computer name as default
for /f "tokens=*" %%i in ('hostname') do set COMPUTER_NAME=%%i

REM Prompt for device ID
echo Enter Device ID (press Enter to use: %COMPUTER_NAME%):
set /p DEVICE_ID_INPUT=
if "%DEVICE_ID_INPUT%"=="" (
    set TICKIT_DEVICE_ID=%COMPUTER_NAME%
) else (
    set TICKIT_DEVICE_ID=%DEVICE_ID_INPUT%
)

REM Prompt for server URL
echo.
echo Enter Server URL (press Enter to use: http://localhost:3000):
set /p SERVER_URL_INPUT=
if "%SERVER_URL_INPUT%"=="" (
    set TICKIT_SERVER_URL=http://localhost:3000
) else (
    set TICKIT_SERVER_URL=%SERVER_URL_INPUT%
)

echo.
echo ========================================
echo Configuration:
echo   Device ID: %TICKIT_DEVICE_ID%
echo   Server URL: %TICKIT_SERVER_URL%
echo ========================================
echo.
echo Starting agent...
echo Press Ctrl+C to stop the agent
echo.

REM Run the agent
node tickit-agent.js

pause

