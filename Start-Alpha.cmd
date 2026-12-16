@echo off
setlocal
cd /d "%~dp0"
echo Behind Home Plate - Integrated Match Alpha v0.1
echo Open Chrome after Ready: http://127.0.0.1:4301/
echo Press Ctrl+C to stop the local server.
node alpha/server.cjs
if errorlevel 1 pause
