@echo off
rem SkillUp: webinar chat server (separate process, port 5002). Needed only for the chat; the site works without it.
rem Keep this window open while the chat is needed. Stop with Ctrl+C.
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
rem 0.0.0.0: Open Server gives every site its own 127.x.x.x address and the browser connects to the port by site name.
"%PHPEXE%" artisan skillup:ws --host=0.0.0.0 --port=5002
