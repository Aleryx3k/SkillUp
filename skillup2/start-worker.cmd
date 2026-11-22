@echo off
rem SkillUp: queue worker (video processing, notifications to enrolled students). Separate process; keep the window open.
rem Without it uploads stay in PROCESSING and course notifications are not delivered. Stop with Ctrl+C.
setlocal
cd /d "%~dp0"
set "PHPEXE="
if defined SKILLUP_PHP set "PHPEXE=%SKILLUP_PHP%"
if not defined PHPEXE for /d %%R in ("%~dp0..\..\modules\php\*7.4*" "%~dp0..\..\modules\PHP*7.4*" "%~dp0..\..\modules\*\PHP*7.4*") do if exist "%%~R\php.exe" if not defined PHPEXE set "PHPEXE=%%~R\php.exe"
if not defined PHPEXE for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHPEXE set "PHPEXE=%%P"
if not defined PHPEXE (
  echo PHP not found: see setup.cmd
  exit /b 1
)
rem --timeout=0: ffmpeg/whisper limit themselves (see the job classes); the worker must not kill a running job earlier.
"%PHPEXE%" artisan queue:work --timeout=0
