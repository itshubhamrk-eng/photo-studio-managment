@echo off
title Studio Management - Frontend
color 0B

echo.
echo  =========================================
echo   Studio Management System - Frontend
echo   Port: 4200
echo  =========================================
echo.

:: Kill any existing process on port 4200
for /f "tokens=5" %%a in ('netstat -aon ^| find ":4200" ^| find "LISTENING"') do (
    echo  [*] Stopping existing process on port 4200 (PID %%a)...
    taskkill /PID %%a /F >nul 2>&1
)

timeout /t 2 /nobreak >nul

cd frontend

if not exist "node_modules" (
    echo  [*] node_modules not found. Running npm install...
    npm install
)

echo  [*] Starting frontend on http://localhost:4200
echo.
npm start

pause
