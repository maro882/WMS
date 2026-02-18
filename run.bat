@echo off
chcp 65001 >nul
title نظام إدارة مساحات العمل - WMS

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║     نظام إدارة مساحات العمل المشتركة                      ║
echo ║     Workspace Management System                            ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

:: Check if node_modules exist
if not exist "backend\node_modules" (
    echo [!] Installing backend dependencies...
    cd backend
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo [!] Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

:: Check if backend port is in use
echo [*] Checking if servers are already running...
netstat -ano | findstr ":3000" >nul 2>&1
if %errorlevel%==0 (
    echo [!] Backend server is already running on port 3000
    set BACKEND_RUNNING=1
) else (
    echo [*] Starting Backend Server...
    start "WMS Backend" cmd /k "cd /d %~dp0backend && npm start"
    set BACKEND_RUNNING=0
    timeout /t 3 /nobreak >nul
)

:: Check if frontend port is in use
netstat -ano | findstr ":5173" >nul 2>&1
if %errorlevel%==0 (
    echo [!] Frontend server is already running on port 5173
    set FRONTEND_RUNNING=1
) else (
    echo [*] Starting Frontend Server...
    start "WMS Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
    set FRONTEND_RUNNING=0
    timeout /t 4 /nobreak >nul
)

echo [*] Opening browser...
start http://localhost:5173

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║  ✅ System is ready!                                       ║
echo ║                                                            ║
echo ║  Frontend: http://localhost:5173                           ║
echo ║  Backend:  http://localhost:3000                           ║
echo ║                                                            ║
echo ║  Login: admin@workspace.com / admin123                     ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Press any key to close this window...
pause >nul
