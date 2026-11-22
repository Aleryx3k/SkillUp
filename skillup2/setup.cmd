@echo off
rem SkillUp: first-time setup for Open Server (creates .env, database, tables, demo data). Run once.
rem Needs only PHP from Open Server and a running MySQL. Options: setup.cmd --help
setlocal
cd /d "%~dp0"
set "PHPEXE="
if defined SKILLUP_PHP set "PHPEXE=%SKILLUP_PHP%"
if not defined PHPEXE for /d %%R in ("%~dp0..\..\modules\php\*7.4*" "%~dp0..\..\modules\PHP*7.4*" "%~dp0..\..\modules\*\PHP*7.4*") do if exist "%%~R\php.exe" if not defined PHPEXE set "PHPEXE=%%~R\php.exe"
if not defined PHPEXE for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHPEXE set "PHPEXE=%%P"
if not defined PHPEXE (
  echo PHP not found. Run setup.cmd from the Open Server console, or set the path:
  echo   set SKILLUP_PHP=C:\OSPanel\modules\php\PHP_7.4\php.exe
  exit /b 1
)
echo PHP: %PHPEXE%
"%PHPEXE%" "%~dp0setup.php" %*
exit /b %ERRORLEVEL%
