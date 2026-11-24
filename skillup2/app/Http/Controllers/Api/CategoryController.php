<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\Audit;
use App\Support\PublicCatalogCache;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Категории и классификаторы (ПР №16).
 *  - GET  /v1/public/categories      — дерево для каталога и фильтров (без входа);
 *  - GET  /v1/admin/categories       — плоский список с числом детей и курсов (ADMIN);
 *  - POST/PATCH/DELETE /v1/admin/categories — управление справочником (ADMIN).
 * Дерево строит три уровня: направление → поднаправление → тема; циклы и самовложение запрещены.
 */
class CategoryController extends Controller
{
    private Audit $audit;

    public function __construct(Audit $audit)
    {
        $this->audit = $audit;
    }

    /** Публичное дерево категорий. */
    public function index(): JsonResponse
    {
        $rows = Category::query()->orderBy('order_num')->orderBy('name')->get();

        return response()->json($this->tree($rows->all(), null));
    }

    /** Плоский список для админки: вид, родитель, число вложенных и привязанных курсов. */
    public function adminIndex(): JsonResponse
    {
        $rows = Category::query()->withCount(['children', 'courses'])
            ->orderBy('kind')->orderBy('order_num')->orderBy('name')->get();

        return response()->json($rows->map(fn (Category $c) => $this->present($c) + [
            'childrenCount' => $c->children_count,
            'coursesCount' => $c->courses_count,
        ])->all());
    }

    public function store(Request $request): JsonResponse
    {
        if ($error = $this->validateInput($request)) {
            return $error;
        }
        $category = (new Category)->forceFill($this->fields($request, null));
        $category->save();
        PublicCatalogCache::forgetCourses();
        $this->log($request, 'Создана категория «'.$category->name.'»');

        return response()->json($this->present($category), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $category = Category::query()->find($id);
        if ($category === null) {
            return response()->json(['error' => 'Категория не найдена'], 404);
        }
        if ($error = $this->validateInput($request, $category)) {
            return $error;
        }
        $category->forceFill($this->fields($request, $category))->save();
        PublicCatalogCache::forgetCourses();
        $this->log($request, 'Изменена категория «'.$category->name.'»');

        return response()->json($this->present($category));
    }

    /** Удаление: вложенные категории удаляются только по одной, курсы отвязываются. */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $category = Category::query()->withCount('children')->find($id);
        if ($category === null) {
            return response()->json(['error' => 'Категория не найдена'], 404);
        }
        if ($category->children_count > 0) {
            return response()->json(['error' => 'Сначала удалите вложенные категории'], 409);
        }
        $name = $category->name;
        $category->courses()->detach();
        $category->delete();
        PublicCatalogCache::forgetCourses();
        $this->log($request, 'Удалена категория «'.$name.'»');

        return response()->json(['ok' => true]);
    }

    /** Элемент дерева: дети собираются рекурсивно из общего списка (глубина не ограничена). */
    private function tree(array $rows, ?string $parentId): array
    {
        $out = [];
        foreach ($rows as $row) {
            if ($row->parent_id !== $parentId) {
                continue;
            }
            $children = $this->tree($rows, (string) $row->id);
            $out[] = $this->present($row) + ['children' => $children];
        }

        return $out;
    }

    private function present(Category $category): array
    {
        return [
            'id' => $category->id,
            'parentId' => $category->parent_id,
            'name' => $category->name,
            'slug' => $category->slug,
            'kind' => $category->kind,
            'kindTitle' => Category::KINDS[$category->kind] ?? $category->kind,
            'description' => $category->description,
            'orderNum' => $category->order_num,
        ];
    }

    /** Проверка полей: название, вид справочника, родитель (без циклов), описание, порядок. */
    private function validateInput(Request $request, ?Category $current = null): ?JsonResponse
    {
        $name = $request->has('name') ? Text::trim((string) $request->input('name')) : (string) ($current->name ?? '');
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || ! Text::valid($name)) {
            return response()->json(['error' => 'Название категории — от 2 до 120 символов'], 400);
        }

        $kind = $request->has('kind') ? $request->input('kind') : ($current->kind ?? 'DIRECTION');
        if (! is_string($kind) || ! array_key_exists($kind, Category::KINDS)) {
            return response()->json(['error' => 'Вид категории: DIRECTION, FORMAT или LEVEL'], 400);
        }

        $parentId = $request->has('parentId') ? $request->input('parentId') : ($current->parent_id ?? null);
        if ($parentId === '') {
            $parentId = null;
        }
        if ($parentId !== null) {
            if (! is_string($parentId) || ($parent = Category::query()->find($parentId)) === null) {
                return response()->json(['error' => 'Родительская категория не найдена'], 400);
            }
            if ($current !== null && ($parent->id === $current->id || $this->isDescendantOf($parent, (string) $current->id))) {
                return response()->json(['error' => 'Нельзя вложить категорию в саму себя или в своего потомка'], 400);
            }
        }

        $order = $request->input('orderNum', $current->order_num ?? 0);
        if (! is_numeric($order) || (int) $order < 0 || (int) $order > 999) {
            return response()->json(['error' => 'Порядок сортировки — число от 0 до 999'], 400);
        }

        $description = $request->has('description') ? $request->input('description') : ($current->description ?? null);
        if ($description !== null && (! is_string($description) || mb_strlen($description) > 500 || ! Text::valid($description))) {
            return response()->json(['error' => 'Описание — текст до 500 символов'], 400);
        }

        return null;
    }

    /** Поля для записи: слаг подбирается из названия и не повторяется. */
    private function fields(Request $request, ?Category $current): array
    {
        $name = Text::trim((string) $request->input('name', $current->name ?? ''));
        $parentId = $request->has('parentId') ? $request->input('parentId') : ($current->parent_id ?? null);
        $description = $request->has('description') ? $request->input('description') : ($current->description ?? null);

        return [
            'name' => $name,
            'slug' => $this->uniqueSlug(
                (string) ($request->input('slug') ?: $name),
                $current === null ? null : (string) $current->id
            ),
            'kind' => (string) $request->input('kind', $current->kind ?? 'DIRECTION'),
            'parent_id' => $parentId === '' ? null : $parentId,
            'description' => $description === null || Text::trim((string) $description) === '' ? null : Text::trim((string) $description),
            'order_num' => (int) $request->input('orderNum', $current->order_num ?? 0),
        ];
    }

    /** Слаг из латиницы: кириллица транслитерируется, повтор получает суффикс -2, -3… */
    private function uniqueSlug(string $source, ?string $exceptId): string
    {
        $base = Str::slug($source);
        if ($base === '') {
            $base = 'category';
        }
        $slug = $base;
        $index = 2;
        while (Category::query()->where('slug', $slug)
            ->when($exceptId !== null, fn ($q) => $q->where('id', '!=', $exceptId))
            ->exists()) {
            $slug = $base.'-'.$index;
            $index++;
        }

        return $slug;
    }

    /** true, если категория $candidate находится внутри поддерева $ancestorId. */
    private function isDescendantOf(Category $candidate, string $ancestorId): bool
    {
        $node = $candidate;
        $guard = 0;
        while ($node->parent_id !== null && $guard < 20) {
            if ((string) $node->parent_id === $ancestorId) {
                return true;
            }
            $node = Category::query()->find((string) $node->parent_id);
            if ($node === null) {
                return false;
            }
            $guard++;
        }

        return false;
    }

    private function log(Request $request, string $message): void
    {
        $user = $request->user();
        if ($user !== null) {
            $this->audit->log((string) $user->id, (string) $user->full_name, $message);
        }
    }
}
