@echo off
chcp 65001 >nul
title WMS - Setup

echo.
echo ╔══════════════════════════════════════════════════════╗
echo ║     نظام إدارة مساحات العمل - التثبيت              ║
echo ╚══════════════════════════════════════════════════════╝
echo.

:: Get the parent directory (WMS folder)
set "WMS_DIR=%~dp0.."

:: Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js غير مثبت!
    echo.
    echo يرجى تثبيت Node.js أولاً من مجلد install
    echo أو من الموقع: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js موجود
for /f "tokens=*" %%i in ('node -v') do echo     الإصدار: %%i
echo.

:: Check if backend folder exists
if not exist "%WMS_DIR%\backend\package.json" (
    echo [ERROR] مجلد backend غير موجود!
    pause
    exit /b 1
)

:: Check if frontend folder exists
if not exist "%WMS_DIR%\frontend\package.json" (
    echo [ERROR] مجلد frontend غير موجود!
    pause
    exit /b 1
)

:: Install backend dependencies
echo [1/3] جاري تثبيت مكونات الخادم...
cd /d "%WMS_DIR%\backend"
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] فشل تثبيت مكونات الخادم
    pause
    exit /b 1
)
echo [OK] تم تثبيت مكونات الخادم
echo.

:: Install frontend dependencies
echo [2/3] جاري تثبيت مكونات الواجهة...
cd /d "%WMS_DIR%\frontend"
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] فشل تثبيت مكونات الواجهة
    pause
    exit /b 1
)
echo [OK] تم تثبيت مكونات الواجهة
echo.

:: Create desktop shortcuts
echo [3/3] جاري إنشاء اختصارات سطح المكتب...

:: Get absolute path to WMS folder
pushd "%WMS_DIR%"
set "WMS_FULL_PATH=%CD%"
popd

:: Create VBS script to make shortcuts
set "VBS_FILE=%TEMP%\create_shortcuts.vbs"

echo Set WshShell = WScript.CreateObject("WScript.Shell") > "%VBS_FILE%"
echo DesktopPath = WshShell.SpecialFolders("Desktop") >> "%VBS_FILE%"
echo. >> "%VBS_FILE%"
echo ' Create Start shortcut >> "%VBS_FILE%"
echo Set StartShortcut = WshShell.CreateShortcut(DesktopPath ^& "\تشغيل النظام - WMS.lnk") >> "%VBS_FILE%"
echo StartShortcut.TargetPath = "%WMS_FULL_PATH%\run.bat" >> "%VBS_FILE%"
echo StartShortcut.WorkingDirectory = "%WMS_FULL_PATH%" >> "%VBS_FILE%"
echo StartShortcut.Description = "تشغيل نظام إدارة مساحات العمل" >> "%VBS_FILE%"
echo StartShortcut.IconLocation = "shell32.dll,137" >> "%VBS_FILE%"
echo StartShortcut.Save >> "%VBS_FILE%"
echo. >> "%VBS_FILE%"
echo ' Create Stop shortcut >> "%VBS_FILE%"
echo Set StopShortcut = WshShell.CreateShortcut(DesktopPath ^& "\إيقاف النظام - WMS.lnk") >> "%VBS_FILE%"
echo StopShortcut.TargetPath = "%WMS_FULL_PATH%\stop.bat" >> "%VBS_FILE%"
echo StopShortcut.WorkingDirectory = "%WMS_FULL_PATH%" >> "%VBS_FILE%"
echo StopShortcut.Description = "إيقاف نظام إدارة مساحات العمل" >> "%VBS_FILE%"
echo StopShortcut.IconLocation = "shell32.dll,131" >> "%VBS_FILE%"
echo StopShortcut.Save >> "%VBS_FILE%"

:: Run VBS script
cscript //nologo "%VBS_FILE%"
del "%VBS_FILE%"

echo [OK] تم إنشاء اختصارات سطح المكتب
echo.

echo ╔══════════════════════════════════════════════════════╗
echo ║              تم التثبيت بنجاح!                       ║
echo ╠══════════════════════════════════════════════════════╣
echo ║                                                      ║
echo ║  تم إنشاء اختصارين على سطح المكتب:                 ║
echo ║  - تشغيل النظام - WMS                               ║
echo ║  - إيقاف النظام - WMS                               ║
echo ║                                                      ║
echo ║  البريد: admin@workspace.com                        ║
echo ║  كلمة المرور: admin123                              ║
echo ║                                                      ║
echo ╚══════════════════════════════════════════════════════╝
echo.
pause
