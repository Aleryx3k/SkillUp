# Сборка пакета для Open Server: готовая папка сайта (код, vendor без dev-зависимостей, собранный фронтенд, .htaccess, скрипты).
# Запускается на ПК разработчика (нужны PHP 7.4, Composer и Node). На ПК проверяющего Composer и Node не нужны.
#   powershell -ExecutionPolicy Bypass -File tools\openserver\build-package.ps1 [-Out A:\SkillUp-openserver] [-Php A:\OSPanel\modules\PHP-7.4\php.exe] [-ComposerPhar ...]
param(
  [string]$Out = (Join-Path (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)))) 'SkillUp-openserver'),
  [string]$Php = 'A:\OSPanel\modules\PHP-7.4\php.exe',
  [string]$ComposerPhar = 'A:\OSPanel\data\PHP-7.4\default\composer\composer.phar',
  [string]$Site = 'skillup',
  [switch]$Force   # собрать поверх существующей папки (файлы перезаписываются, ничего не удаляется)
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$kit = $PSScriptRoot
$dest = Join-Path $Out $Site

function Native([scriptblock]$Block) {
  $prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try { & $Block } finally { $ErrorActionPreference = $prev }
}
function Step($t) { Write-Host ''; Write-Host "== $t" -ForegroundColor Cyan }

if (-not (Test-Path $Php)) { throw "PHP 7.4 не найден: $Php" }
if (-not (Test-Path $ComposerPhar)) { throw "composer.phar не найден: $ComposerPhar" }
if (-not $Force -and (Test-Path $dest) -and (Get-ChildItem $dest -Force | Select-Object -First 1)) {
  throw "Папка $dest не пуста. Удалите её вручную или укажите другой -Out (сборка ничего не удаляет)."
}

Step 'Код бэкенда'
New-Item -ItemType Directory -Force $dest | Out-Null
$src = Join-Path $repo 'backend-php'
Native { robocopy $src $dest /E /XD tests vendor node_modules .phpunit.cache storage /XF .env .phpunit.result.cache phpunit.xml *.log /NFL /NDL /NJH /NJS /NP | Out-Null }
if ($LASTEXITCODE -ge 8) { throw 'robocopy: ошибка копирования кода' }
foreach ($d in 'storage\app\files', 'storage\framework\cache', 'storage\framework\sessions', 'storage\framework\views', 'storage\logs', 'bootstrap\cache') {
  New-Item -ItemType Directory -Force (Join-Path $dest $d) | Out-Null
}

# Кэш провайдеров из рабочего дерева ссылается на dev-пакеты: его пересоберёт composer.
Remove-Item (Join-Path $dest 'bootstrap\cache\*.php') -Force -ErrorAction SilentlyContinue

Step 'Зависимости PHP (без dev)'
Copy-Item (Join-Path $src 'composer.json'), (Join-Path $src 'composer.lock') $dest -Force
Push-Location $dest
try {
  Native { & $Php -d output_buffering=0 $ComposerPhar install --no-dev --optimize-autoloader --no-interaction --no-scripts }
  if ($LASTEXITCODE -ne 0) { throw 'composer install не удался' }
  # Проверка запуска: .env в пакете нет (его создаёт setup.cmd), поэтому ключи задаются на время проверки.
  $env:APP_KEY = 'base64:' + [Convert]::ToBase64String((1..32 | ForEach-Object { 7 })); $env:JWT_SECRET = 'x' * 64; $env:JITSI_APP_SECRET = 'y' * 32; $env:DB_CONNECTION = 'mysql'
  Native { & $Php artisan package:discover --ansi }
  Native { & $Php artisan route:list | Out-Null }
  Remove-Item Env:APP_KEY, Env:JWT_SECRET, Env:JITSI_APP_SECRET, Env:DB_CONNECTION -ErrorAction SilentlyContinue
  if ($LASTEXITCODE -ne 0) { throw 'artisan не запускается: пакет собран неверно' }
} finally { Pop-Location }

Step 'Фронтенд'
$web = Join-Path $repo 'frontend'
if (-not (Test-Path (Join-Path $web 'node_modules'))) { throw "frontend\node_modules не найден: выполните npm install в $web" }
Push-Location $web
try {
  $env:VITE_WS_PORT = '5002'
  Native { & npm run build }
  if ($LASTEXITCODE -ne 0) { throw 'сборка фронтенда не удалась' }
} finally { Remove-Item Env:VITE_WS_PORT -ErrorAction SilentlyContinue; Pop-Location }
Copy-Item (Join-Path $web 'dist\*') (Join-Path $dest 'public') -Recurse -Force

Step 'Скрипты и документация'
Copy-Item (Join-Path $kit 'root.htaccess') (Join-Path $dest '.htaccess') -Force
foreach ($f in 'setup.cmd', 'setup.php', 'start-chat.cmd', 'start-worker.cmd', 'README-OPENSERVER.md') { Copy-Item (Join-Path $kit $f) $dest -Force }

Step 'Готово'
Write-Host "Пакет: $dest"
Write-Host "Скопируйте папку '$Site' в OSPanel\domains\ на ПК проверяющего и следуйте README-OPENSERVER.md."
