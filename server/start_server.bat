@echo off
REM Starts the ICMR Node/Express API server (port 5001).
REM Requires MySQL running first: D:\icmr_project\mysql\start_mysql.bat
cd /d "%~dp0.."
node server\index.js
