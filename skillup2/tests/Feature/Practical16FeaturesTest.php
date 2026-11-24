<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\PublicCatalogCache;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class Practical16FeaturesTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role, string $email): User
    {
        $user = (new User)->forceFill([
            'email' => $email,
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Тест '.$role,
            'role' => $role,
        ]);
        $user->save();

        return $user;
    }

    private function authHeader(User $user): array
    {
        $token = app(JwtTokens::class)->issue($user);

        return ['Authorization' => 'Bearer '.$token];
    }

    public function test_public_categories_and_course_filtering_work_with_cache(): void
    {
        PublicCatalogCache::forgetAll();

        $teacher = $this->makeUser(Role::TEACHER, 'teacher-cat@skillup.ru');
        $courseA = (new Course)->forceFill(['title' => 'Курс Frontend', 'teacher_id' => $teacher->id]);
        $courseA->save();
        $courseB = (new Course)->forceFill(['title' => 'Курс SQL', 'teacher_id' => $teacher->id]);
        $courseB->save();

        $catFront = (new Category)->forceFill([
            'name' => 'Frontend',
            'slug' => 'frontend',
            'kind' => 'DIRECTION',
            'order_num' => 1,
        ]);
        $catFront->save();
        $courseA->categories()->attach($catFront->id);

        $this->getJson('/v1/public/categories')
            ->assertStatus(200)
            ->assertJsonFragment(['slug' => 'frontend', 'name' => 'Frontend']);

        $filtered = $this->getJson('/v1/public/courses?category=frontend&kind=DIRECTION');
        $filtered->assertStatus(200)
            ->assertJsonFragment(['title' => 'Курс Frontend'])
            ->assertJsonMissing(['title' => 'Курс SQL']);
    }

    public function test_admin_categories_crud_and_settings(): void
    {
        $admin = $this->makeUser(Role::ADMIN, 'admin-p16@skillup.ru');
        $headers = $this->authHeader($admin);

        $created = $this->withHeaders($headers)->postJson('/v1/admin/categories', [
            'name' => 'Новая категория',
            'kind' => 'DIRECTION',
            'orderNum' => 5,
        ]);
        $created->assertStatus(201)->assertJsonFragment(['name' => 'Новая категория']);
        $id = $created->json('id');

        $this->withHeaders($headers)->getJson('/v1/admin/categories')
            ->assertStatus(200)
            ->assertJsonFragment(['id' => $id]);

        $this->withHeaders($headers)->patchJson('/v1/admin/categories/'.$id, ['name' => 'Обновлённая'])
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'Обновлённая']);

        $this->withHeaders($headers)->deleteJson('/v1/admin/categories/'.$id)
            ->assertStatus(200)
            ->assertJson(['ok' => true]);

        $this->withHeaders($headers)->getJson('/v1/admin/settings')
            ->assertStatus(200)
            ->assertJsonStructure(['settings']);

        $this->withHeaders($headers)->patchJson('/v1/admin/settings', [
            'settings' => ['report.organization' => 'АНО «СкиллАп Тест»'],
        ])->assertStatus(200)->assertJsonFragment([
            'key' => 'report.organization',
            'value' => 'АНО «СкиллАп Тест»',
        ]);
    }

    public function test_reports_preserve_query_params_and_export_formats(): void
    {
        $admin = $this->makeUser(Role::ADMIN, 'admin-rep@skillup.ru');
        $headers = $this->authHeader($admin);

        $this->withHeaders($headers)
            ->getJson('/v1/admin/reports/enrollments?from=2026-10-01&to=2026-10-15&reason=audit')
            ->assertStatus(200)
            ->assertJsonPath('period.slug', '20261001-20261015');

        foreach (['csv', 'json', 'xml', 'xlsx', 'docx', 'pdf'] as $format) {
            $this->withHeaders($headers)
                ->get('/v1/admin/reports/enrollments/download/'.$format.'?from=2026-10-01&to=2026-10-15')
                ->assertStatus(200);
        }

        $this->withHeaders($headers)
            ->get('/v1/admin/reports/enrollments/archive?from=2026-10-01&to=2026-10-15')
            ->assertStatus(200);
    }

    public function test_avatar_upload_and_delete(): void
    {
        $student = $this->makeUser(Role::STUDENT, 'student-av@skillup.ru');
        $headers = $this->authHeader($student);

        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
        $tmp = tempnam(sys_get_temp_dir(), 'av_');
        file_put_contents($tmp, $png);
        $file = new UploadedFile($tmp, 'avatar.png', 'image/png', null, true);

        $upload = $this->withHeaders($headers)->post('/v1/auth/me/avatar', ['avatar' => $file]);
        $upload->assertStatus(200);
        $avatarUrl = $upload->json('avatarUrl');
        $this->assertNotEmpty($avatarUrl);

        $this->get($avatarUrl)->assertStatus(200);

        $this->withHeaders($headers)->delete('/v1/auth/me/avatar')
            ->assertStatus(200)
            ->assertJsonPath('avatarUrl', null);
    }
}
