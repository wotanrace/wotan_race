@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 script_nationality.py
) else (
  python script_nationality.py
)
echo.
pause
endlocal
