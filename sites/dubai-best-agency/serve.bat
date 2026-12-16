@echo off
cd /d "%~dp0"
echo.
echo  Local preview server is starting.
echo  Open this address in your browser:
echo.
echo      http://localhost:8000/working/preview.html
echo.
echo  (Close this window or press Ctrl+C to stop.)
echo.
where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 8000 --bind 127.0.0.1
) else (
  python -m http.server 8000 --bind 127.0.0.1
)
pause
