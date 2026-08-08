@echo off
title Studio Management - Backend
color 0A

echo.
echo  =========================================
echo   Studio Management System - Backend
echo   Port: 8080
echo  =========================================
echo.

:: Kill any existing process on port 8080
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8080" ^| find "LISTENING"') do (
    echo  [*] Stopping existing process on port 8080 (PID %%a)...
    taskkill /PID %%a /F >nul 2>&1
)

timeout /t 2 /nobreak >nul

set JAR=backend\target\photomgmt-1.0.0.jar

if not exist "%JAR%" (
    echo  [!] JAR not found: %JAR%
    echo  [!] Please build the project first with Maven.
    pause
    exit /b 1
)

echo  [*] Starting backend...
echo.
java -jar "%JAR%"

pause
