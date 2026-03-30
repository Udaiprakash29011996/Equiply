@echo off
SETLOCAL EnableDelayedExpansion

TITLE Eq Book Runner

echo ====================================================
echo           Eq Book - Local & Network Host
echo ====================================================
echo.

:: Ensure dependencies are present
if not exist "node_modules\" (
    echo [INFO] node_modules not found. Running npm install...
    call npm install
)

:: Start both servers in THIS terminal
echo [INFO] Launching Backend and Frontend together...
npm run start:all

pause
