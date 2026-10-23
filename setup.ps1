# SkillUp: one-time setup on a new PC (Open Server / XAMPP / plain PHP).
#   powershell -ExecutionPolicy Bypass -File .\setup.ps1 -DbPassword "..." [-WithData] [-MysqlBin "C:\...\mysql.exe"]
# What it does: checks PHP/Composer/Node, writes backend-php\.env, creates the database, loads data (or demo seed),
# installs PHP and Node dependencies. It never deletes anything and refuses to touch a non-empty database without -Force.
param(
  [string]$DbHost = '127.0.0.1',
  [int]$DbPort = 3306,
  [string]$DbName = 'skillup',
  [string]$DbUser = 'root',
  [string]$DbPassword = '',
  [string]$MysqlBin = '',
  [switch]$WithData,
  [switch]$SkipInstall,
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$api = Join-Path $root 'backend-php'
$web = Join-Path $root 'frontend'
$dataDir = Join-Path (Split-Path -Parent $root) 'data'

# Windows PowerShell 5.1 treats text on stderr of native programs as an error under $ErrorActionPreference = 'Stop'
# when output is redirected (Composer and npm write progress there). Native runs: only the exit code decides.
function Native([scriptblock]$Block) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { & $Block } finally { $ErrorActionPreference = $prev }
}
function Step($text) { Write-Host ""; Write-Host "== $text" -ForegroundColor Cyan }
function Need($cmd, $hint) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "'$cmd' not found in PATH. $hint" }
}
function Set-EnvValue($file, $key, $value) {
  $text = [IO.File]::ReadAllText($file)
  $line = "$key=$value"
  if ($text -match "(?m)^$([regex]::Escape($key))=.*$") {
    $text = [regex]::Replace($text, "(?m)^$([regex]::Escape($key))=.*$", { param($m) $line })
  } else {
    $text = $text.TrimEnd() + "`r`n$line`r`n"
  }
  [IO.File]::WriteAllText($file, $text, (New-Object Text.UTF8Encoding($false)))
}

Step 'Checking tools'
Need php 'Open Server: pick the PHP-8.4 module for the console; XAMPP: add C:\xampp\php to PATH (PHP must be 8.4+).'
# Double quotes inside php -r arguments are mangled by Windows PowerShell 5.1: keep PHP snippets free of them.
$ver = ((& php -r 'echo PHP_VERSION;') -split '\.')[0..1] -join '.'
if ([version]$ver -lt [version]'8.4') { throw "PHP 8.4+ is required, found $ver. The project will not install on older PHP." }
$exts = @('pdo_mysql', 'intl', 'gd', 'mbstring', 'bcmath', 'zip', 'fileinfo', 'sockets', 'openssl')
$missing = @($exts | Where-Object { (& php -r "echo extension_loaded('$_') ? '1' : '0';") -ne '1' })
if ($missing.Count -gt 0) { throw ("Enable these PHP extensions in php.ini (extension=NAME) and rerun: " + ($missing -join ', ')) }
if (-not $SkipInstall) { Need composer 'Install Composer 2 (https://getcomposer.org) or use the Composer module of Open Server.' }
if (-not $SkipInstall) { Need npm 'Install Node.js 20+ (https://nodejs.org) or use the Node module of Open Server.' }
Write-Host "PHP $ver, extensions OK"
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { Write-Host 'ffmpeg not found: video will stay unprocessed (optional, see START-HERE.md).' -ForegroundColor Yellow }

Step 'Writing backend-php\.env'
$envFile = Join-Path $api '.env'
if (-not (Test-Path $envFile)) { Copy-Item (Join-Path $api '.env.example') $envFile }
Set-EnvValue $envFile 'APP_ENV' 'local'
Set-EnvValue $envFile 'APP_URL' 'http://localhost:8000'
Set-EnvValue $envFile 'CORS_ORIGIN' 'http://localhost:5173'
Set-EnvValue $envFile 'DB_CONNECTION' 'mysql'
Set-EnvValue $envFile 'DB_HOST' $DbHost
Set-EnvValue $envFile 'DB_PORT' "$DbPort"
Set-EnvValue $envFile 'DB_DATABASE' $DbName
Set-EnvValue $envFile 'DB_USERNAME' $DbUser
Set-EnvValue $envFile 'DB_PASSWORD' $DbPassword
$jwt = -join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
if ([IO.File]::ReadAllText($envFile) -notmatch '(?m)^JWT_SECRET=.{32,}') { Set-EnvValue $envFile 'JWT_SECRET' $jwt }

$keyFile = Join-Path $dataDir 'APP_KEY.txt'
if ($WithData) {
  if (-not (Test-Path $keyFile)) { throw "data\APP_KEY.txt not found next to the skillup folder: the data cannot be decrypted without it." }
  Set-EnvValue $envFile 'APP_KEY' ((Get-Content $keyFile -Raw).Trim() -replace '^APP_KEY=', '')
}

Step 'Installing PHP dependencies'
Push-Location $api
try {
  if (-not $SkipInstall) { Native { & composer install --no-interaction }; if ($LASTEXITCODE -ne 0) { throw 'composer install failed' } }
  if (-not $WithData -and ([IO.File]::ReadAllText($envFile) -notmatch '(?m)^APP_KEY=base64:')) {
    Native { & php artisan key:generate --force }; if ($LASTEXITCODE -ne 0) { throw 'key:generate failed' }
  }

  Step "Database $DbName on ${DbHost}:$DbPort"
  $env:SK_HOST = $DbHost; $env:SK_PORT = "$DbPort"; $env:SK_USER = $DbUser; $env:SK_PASS = $DbPassword; $env:SK_DB = $DbName
  $probe = @'
try {
  $pdo = new PDO("mysql:host=".getenv("SK_HOST").";port=".getenv("SK_PORT"), getenv("SK_USER"), getenv("SK_PASS"));
  $v = $pdo->query("SELECT VERSION()")->fetchColumn();
  echo "version=$v\n";
  $db = getenv("SK_DB");
  $pdo->exec("CREATE DATABASE IF NOT EXISTS `$db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
  $n = (int)$pdo->query("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ".$pdo->quote($db))->fetchColumn();
  echo "tables=$n\n";
} catch (Throwable $e) { fwrite(STDERR, "DBERROR: ".$e->getMessage()."\n"); exit(2); }
'@
  $probeFile = Join-Path $env:TEMP 'skillup-dbprobe.php'
  [IO.File]::WriteAllText($probeFile, "<?php`r`n" + $probe, (New-Object Text.UTF8Encoding($false)))
  $out = & php $probeFile 2>&1
  Remove-Item -LiteralPath $probeFile -Force -ErrorAction SilentlyContinue
  if ($LASTEXITCODE -ne 0) { throw "Cannot connect to MySQL: $out`nCheck host/port/user/password (Open Server: MySQL listens on its own address such as 127.0.1.28, see the panel)." }
  $version = ($out | Where-Object { $_ -like 'version=*' }) -replace 'version=', ''
  $tables = [int](($out | Where-Object { $_ -like 'tables=*' }) -replace 'tables=', '')
  Write-Host "MySQL/MariaDB version: $version"
  if ($version -match 'MariaDB') { Write-Host 'WARNING: MariaDB is not supported (the project is built and tested on MySQL 8.4). Expect problems.' -ForegroundColor Yellow }
  if ($tables -gt 0 -and -not $Force) { throw "Database '$DbName' is not empty ($tables tables). Use another -DbName or pass -Force if you really want to load into it." }

  if ($WithData) {
    Step 'Loading data (dump + files)'
    $sql = Join-Path $dataDir 'skillup.sql'
    if (-not (Test-Path $sql)) { throw "$sql not found" }
    if ($MysqlBin -eq '') { $cmd = Get-Command mysql -ErrorAction SilentlyContinue; if ($cmd) { $MysqlBin = $cmd.Source } }
    if ($MysqlBin -eq '' -or -not (Test-Path $MysqlBin)) { throw 'mysql client not found. Pass -MysqlBin "C:\path\to\mysql.exe" (Open Server: modules\MySQL-8.4\bin\mysql.exe).' }
    $env:MYSQL_PWD = $DbPassword
    Native { & cmd.exe /c "`"$MysqlBin`" -h$DbHost -P$DbPort -u$DbUser --default-character-set=utf8mb4 $DbName < `"$sql`"" }
    if ($LASTEXITCODE -ne 0) { throw 'Loading skillup.sql failed' }
    $filesSrc = Join-Path $dataDir 'files'
    if (Test-Path $filesSrc) {
      $dest = Join-Path $api 'storage\app\files'
      New-Item -ItemType Directory -Force $dest | Out-Null
      Copy-Item (Join-Path $filesSrc '*') $dest -Recurse -Force
      Write-Host "Files copied to $dest"
    }
    Native { & php artisan migrate --force }; if ($LASTEXITCODE -ne 0) { throw 'migrate failed' }
  } else {
    Step 'Migrations and demo data'
    Native { & php artisan migrate --force }; if ($LASTEXITCODE -ne 0) { throw 'migrate failed' }
    Native { & php artisan db:seed --force }; if ($LASTEXITCODE -ne 0) { throw 'db:seed failed' }
  }
} finally {
  Pop-Location
  Remove-Item Env:SK_PASS -ErrorAction SilentlyContinue
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

if (-not $SkipInstall) {
  Step 'Installing frontend dependencies'
  Push-Location $web
  try { Native { & npm install }; if ($LASTEXITCODE -ne 0) { throw 'npm install failed' } } finally { Pop-Location }
}

Step 'Done'
Write-Host 'Next: run start.cmd (or: powershell -ExecutionPolicy Bypass -File .\start.ps1), then open http://localhost:5173'
Write-Host 'Demo logins (only with the demo seed): admin@skillup.ru / teacher@skillup.ru / student@skillup.ru, password password123'
