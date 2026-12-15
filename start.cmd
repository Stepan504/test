@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3.12 -m venv .venv || goto failed
)
if not exist ".venv\installed.txt" goto install
fc /b backend\requirements.txt .venv\installed.txt >nul
if not errorlevel 1 goto launch
:install
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt || goto failed
copy /y backend\requirements.txt .venv\installed.txt >nul
:launch
echo Open http://127.0.0.1:3000 after startup. Keep this window open.
.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 3000
if errorlevel 1 goto failed
exit /b
:failed
echo Check Python 3.12 and pip network access. See the error above.
pause
exit /b 1
