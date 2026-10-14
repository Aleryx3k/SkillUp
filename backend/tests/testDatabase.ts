import "dotenv/config";

/**
 * Адрес отдельной базы для тестов. Берётся из TEST_DATABASE_URL, а если он не задан —
 * из DATABASE_URL с заменой имени базы `skillup` на `skillup_test`.
 *
 * Тесты создают и удаляют данные, поэтому база обязана оканчиваться на `_test`:
 * иначе прогон остановится и рабочие данные не пострадают.
 */
export function testDatabaseUrl(): string {
  const explicit = process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  const url = explicit || (base ? base.replace(/\/([^/?]+)(\?|$)/, (_m, db: string, tail: string) => `/${db.replace(/_test$/, "")}_test${tail}`) : "");
  if (!url) throw new Error("Задайте TEST_DATABASE_URL или DATABASE_URL для тестов");

  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) {
    throw new Error(`Тесты запускаются только на базе с суффиксом _test, получена «${name}»`);
  }
  return url;
}
