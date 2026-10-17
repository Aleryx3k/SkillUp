# Запуск контрактного набора против Node (5001, база skillup_test) и PHP (8001, база skillup_contract).
# Сервера нужно поднять заранее (см. README в backend-php). Хуки повышения роли и заготовки работают ТОЛЬКО
# на тестовых базах. Пароли берутся из backend/.env и backend-php/.env и никуда не печатаются.
#   powershell -NoProfile -File contract/run.ps1 [группа ...]
$ErrorActionPreference = 'Stop'
$pgUrl = ((Get-Content A:\SkillUp\backend\.env | Select-String '^DATABASE_URL=').Line -replace '^DATABASE_URL="?','' -replace '"\s*$','')
if ($pgUrl -notmatch 'postgresql://([^:]+):([^@]+)@([^:/]+):(\d+)/') { throw 'bad DATABASE_URL' }
$env:PGPASSWORD = $Matches[2]
$pgUser = $Matches[1]
$env:MYSQL_PWD = ((Get-Content A:\SkillUp\backend-php\.env | Select-String '^DB_PASSWORD=').Line -replace '^DB_PASSWORD=','').Trim('"')
$psql = 'C:\Program Files\PostgreSQL\16\bin\psql.exe'
$mysql = 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe'

# Задания практики для сценариев (в тестовых базах сида нет): идемпотентно. Только ASCII: консоль Windows портит кириллицу в аргументах.
& $psql -h localhost -U $pgUser -d skillup_test -q -c "INSERT INTO lab_tasks (id, code, title, hint, order_num, reward_xp) VALUES (gen_random_uuid(), 'ctr1', 'Contract task 1', 'hint', 9001, 25), (gen_random_uuid(), 'ctr2', 'Contract task 2', NULL, 9002, 25) ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, hint = EXCLUDED.hint"
& $mysql -h 127.0.0.1 -u root --default-character-set=utf8mb4 skillup_contract -e "DELETE FROM lab_tasks WHERE code IN ('ctr1', 'ctr2') AND title NOT LIKE 'Contract task%'; INSERT IGNORE INTO lab_tasks (id, code, title, hint, order_num, reward_xp) VALUES (UUID(), 'ctr1', 'Contract task 1', 'hint', 9001, 25), (UUID(), 'ctr2', 'Contract task 2', NULL, 9002, 25)"

$env:CONTRACT_NODE_URL = 'http://localhost:5001'
$env:CONTRACT_PHP_URL = 'http://127.0.0.1:8001'
$env:CONTRACT_NODE_PROMOTE = "`"$psql`" -h localhost -U $pgUser -d skillup_test -c `"UPDATE users SET role='{role}' WHERE id='{id}'`""
$env:CONTRACT_PHP_PROMOTE = "`"$mysql`" -h 127.0.0.1 -u root skillup_contract -e `"UPDATE users SET role='{role}' WHERE id='{id}'`""
Set-Location A:\SkillUp
node contract/run.mjs @args
exit $LASTEXITCODE
