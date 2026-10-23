# SkillUp: start everything for development (4 windows: API, queue worker, chat, frontend). Close the windows to stop.
#   powershell -ExecutionPolicy Bypass -File .\start.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$api = Join-Path $root 'backend-php'
$web = Join-Path $root 'frontend'

if (-not (Test-Path (Join-Path $api '.env'))) { throw 'backend-php\.env not found: run setup.ps1 first.' }
if (-not (Test-Path (Join-Path $api 'vendor'))) { throw 'backend-php\vendor not found: run setup.ps1 first.' }
if (-not (Test-Path (Join-Path $web 'node_modules'))) { throw 'frontend\node_modules not found: run setup.ps1 first.' }

function Launch($title, $dir, $command) {
  $inner = "`$Host.UI.RawUI.WindowTitle = '$title'; Set-Location '$dir'; $command"
  Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $inner | Out-Null
}

# Windows: php artisan serve handles one request at a time, which is enough for a demo.
Launch 'SkillUp API :8000' $api 'php artisan serve --port=8000'
Launch 'SkillUp queue (video, notifications)' $api 'php artisan queue:work --timeout=0'
Launch 'SkillUp chat :5002' $api 'php artisan skillup:ws --port=5002'
Launch 'SkillUp frontend :5173' $web 'npm run dev'

Write-Host 'Started: API 8000, queue, chat 5002, frontend 5173.'
Write-Host 'Open http://localhost:5173 in a few seconds.'
