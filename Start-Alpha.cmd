@echo off
setlocal
cd /d "%~dp0"
echo Behind Home Plate - Innings 7-9 and catcher career
echo Open Chrome after Ready: http://127.0.0.1:4302/
echo Press Ctrl+C to stop the local server.
node alpha/server.cjs --port 4302
if errorlevel 1 pause
