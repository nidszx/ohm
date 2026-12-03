@echo off
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
start "" http://127.0.0.1:8765/
python tools\local_server.py
pause
