@echo off
title Studio Management - Start All
color 0E

echo.
echo  =========================================
echo   Studio Management System
echo   Starting Backend + Frontend
echo  =========================================
echo.

:: Launch backend in a new window
start "Studio Backend (8080)" cmd /k "cd /d %~dp0 && start-backend.bat"

:: Small delay so backend window opens first
timeout /t 2 /nobreak >nul

:: Launch frontend in a new window
start "Studio Frontend (4200)" cmd /k "cd /d %~dp0 && start-frontend.bat"

echo  [*] Both services are launching in separate windows.
echo  [*] Backend  -> http://localhost:8080/api/actuator/health
echo  [*] Frontend -> http://localhost:4200
echo.
timeout /t 3 /nobreak >nul
exit
