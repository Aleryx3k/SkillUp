<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Course;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Справочник категорий для практической работы №16: три вида классификатора, у каждого корня
 * три подкатегории, у подкатегорий — свои темы. Курсы привязываются к направлению, формату и уровню,
 * чтобы фильтрация в каталоге была наглядной.
 *
 *   php artisan db:seed --class=CategorySeeder
 */
class CategorySeeder extends Seeder
{
    /** Вид => [корень => [дети…]] */
    private const TREE = [
        'DIRECTION' => [
            'Программирование' => ['Frontend', 'Backend', 'Базы данных'],
            'Дизайн' => ['UI/UX', 'Прототипирование', 'Графика'],
            'Аналитика' => ['Анализ данных', 'Отчётность', 'BI-дашборды'],
        ],
        'FORMAT' => [
            'Онлайн-курс' => ['Самостоятельный', 'С проверкой заданий', 'С вебинарами'],
            'Вебинар' => ['Разбор кейсов', 'Открытый урок', 'Мастер-класс'],
            'Семинар' => ['Практикум', 'Воркшоп', 'Консультация'],
        ],
        'LEVEL' => [
            'Начальный' => ['Без опыта', 'Для новичков', 'Первый курс'],
            'Средний' => ['С базой', 'Для практикующих', 'Второй курс'],
            'Продвинутый' => ['Экспертный', 'Для профи', 'Карьерный'],
        ],
    ];

    /** Третий уровень вложенности: подкатегории внутри подкатегорий. */
    private const SUBTREE = [
        'Frontend' => ['HTML и CSS', 'JavaScript и фреймворки'],
        'Базы данных' => ['SQL-запросы', 'Проектирование схем'],
        'UI/UX' => ['Исследования', 'Дизайн-системы'],
    ];

    /** Признаки в названии курса → название категории направления. */
    private const RULES = [
        'Frontend' => ['javascript', 'html', 'typescript'],
        'Backend' => ['python', 'git', 'php', 'laravel', 'docker', 'тестирование', 'безопасность', 'алгоритм', 'websocket', 'rest api'],
        'Базы данных' => ['sql', 'проектирование бд'],
        'Прототипирование' => ['figma', 'дизайн-систем'],
        'UI/UX' => ['ui/ux', 'мобильных приложений', 'продуктовый дизайн'],
        'Анализ данных' => ['аналитик', 'bi-дашборд'],
    ];

    public function run(): void
    {
        $order = 0;
        foreach (self::TREE as $kind => $roots) {
            foreach ($roots as $rootName => $children) {
                $order++;
                $root = $this->node($rootName, $kind, null, $order);
                $childOrder = 0;
                foreach ($children as $childName) {
                    $childOrder++;
                    $child = $this->node($childName, $kind, (string) $root->id, $childOrder);

                    // Третий уровень — там, где вложенность наглядна (пример иерархии из задания).
                    $grandOrder = 0;
                    foreach (self::SUBTREE[$childName] ?? [] as $grandName) {
                        $grandOrder++;
                        $this->node($grandName, $kind, (string) $child->id, $grandOrder);
                    }
                }
            }
        }

        $this->attachCourses();

        if ($this->command !== null) {
            $this->command->info('Категорий в справочнике: '.Category::query()->count());
        }
    }

    /** Узел справочника: повторный запуск не создаёт дублей (ищет по слагу). */
    private function node(string $name, string $kind, ?string $parentId, int $order): Category
    {
        $slug = Str::slug($name);
        $existing = Category::query()->where('slug', $slug)->first();
        if ($existing !== null) {
            return $existing;
        }
        $category = (new Category)->forceFill([
            'name' => $name,
            'slug' => $slug,
            'kind' => $kind,
            'parent_id' => $parentId,
            'order_num' => $order,
        ]);
        $category->save();

        return $category;
    }

    /** Курс получает направление, формат и уровень — данные для демонстрации фильтрации. */
    private function attachCourses(): void
    {
        $formatId = $this->id('С проверкой заданий');
        $levelId = $this->id('С базой');

        foreach (Course::query()->orderBy('created_at')->get() as $course) {
            $ids = [];
            foreach (self::RULES as $name => $keywords) {
                foreach ($keywords as $keyword) {
                    if (mb_stripos((string) $course->title, $keyword) !== false) {
                        $ids[] = $this->id($name);
                    }
                }
            }
            if ($ids === []) {
                $ids[] = $this->id('Frontend');
            }
            $ids[] = $formatId;
            $ids[] = $levelId;

            $course->categories()->sync(array_values(array_unique(array_filter($ids))));
        }
    }

    private function id(string $name): ?string
    {
        return Category::query()->where('name', $name)->value('id');
    }
}
