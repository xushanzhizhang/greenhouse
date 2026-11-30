@echo off
setlocal
chcp 65001 >nul
rem ============================================================
rem  Digital Twin Application Technology - dashboard launcher
rem  Just double click this file. Keep it in the project folder.
rem ============================================================
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "PORT=8090"
set "URL=http://localhost:%PORT%/web/index.html?v=%RANDOM%%RANDOM%"
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"

cd /d "%ROOT%"

netstat -ano | findstr /c:":%PORT%" | findstr /c:"LISTENING" >nul 2>nul
if not errorlevel 1 goto open

echo [1/3] Starting local server on port %PORT% ...

where node >nul 2>nul
if not errorlevel 1 (
  start "greenhouse-server" /min node "%ROOT%\server.mjs" %PORT%
  goto waitport
)

where py >nul 2>nul
if not errorlevel 1 (
  start "greenhouse-server" /min py -3 "%ROOT%\serve.py" %PORT%
  goto waitport
)

where python >nul 2>nul
if not errorlevel 1 (
  start "greenhouse-server" /min python "%ROOT%\serve.py" %PORT%
  goto waitport
)

echo [X] Node.js or Python not found on this computer.
echo     Install Python 3 (python.org) and try again.
pause
exit /b 1

:waitport
echo [2/3] Waiting for the server to be ready ...
set /a TRIES=0
:waitloop
timeout /t 1 >nul
netstat -ano | findstr /c:":%PORT%" | findstr /c:"LISTENING" >nul 2>nul
if not errorlevel 1 goto open
set /a TRIES+=1
if %TRIES% lss 15 goto waitloop
echo [X] Server failed to start on port %PORT%.
echo     Close other programs using port %PORT% and try again.
pause
exit /b 2

:open
echo [3/3] Opening the dashboard: %URL%
if exist "%CHROME%" (
  start "" "%CHROME%" --kiosk --disable-pinch --overscroll-history-navigation=0 "%URL%"
) else (
  start "" "%URL%"
)
exit /b 0