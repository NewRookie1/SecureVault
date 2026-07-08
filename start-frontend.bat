@echo off
cd /d "%~dp0frontend"
echo Installing Node.js dependencies...
call npm install
echo Starting React frontend...
call npm start
pause
