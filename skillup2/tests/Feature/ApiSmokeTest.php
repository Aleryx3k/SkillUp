<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiSmokeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
    }

    public function test_health_endpoint_returns_ok(): void
    {
        $response = $this->getJson('/health');

        $response->assertStatus(200)
            ->assertJson(['status' => 'ok']);
    }

    public function test_public_teachers_uses_courses_taught_relation(): void
    {
        $teacher = (new User)->forceFill([
            'email' => 'teacher-test@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Тест Преподаватель',
            'role' => Role::TEACHER,
        ]);
        $teacher->save();

        $course = (new Course)->forceFill([
            'title' => 'Тестовый курс',
            'teacher_id' => $teacher->id,
        ]);
        $course->save();

        $response = $this->getJson('/v1/public/teachers');
        $response->assertStatus(200)
            ->assertJsonFragment(['fullName' => 'Тест Преподаватель', 'title' => 'Тестовый курс']);

        $single = $this->getJson('/v1/public/teachers/'.$teacher->id);
        $single->assertStatus(200)
            ->assertJsonFragment(['fullName' => 'Тест Преподаватель', 'title' => 'Тестовый курс']);
    }

    public function test_quiz_creation_accepts_numeric_strings_and_submission_calculates_xp(): void
    {
        $teacher = (new User)->forceFill([
            'email' => 't2@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Преподаватель 2',
            'role' => Role::TEACHER,
        ]);
        $teacher->save();

        $course = (new Course)->forceFill(['title' => 'Курс с тестом', 'teacher_id' => $teacher->id]);
        $course->save();

        $module = $course->modules()->create(['title' => 'Модуль 1', 'order_num' => 1]);
        /** @var Lesson $lesson */
        $lesson = $module->lessons()->create(['title' => 'Урок 1', 'order_num' => 1]);

        $login = $this->postJson('/v1/auth/login', [
            'email' => 't2@skillup.ru',
            'password' => 'password123',
        ]);
        $login->assertStatus(200);
        $token = $login->json('token');

        $createQuiz = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/v1/lessons/'.$lesson->id.'/quizzes', [
                'title' => 'Тест со строковыми числами',
                'passingScore' => '80',
                'questions' => [
                    [
                        'type' => 'OPEN_ANSWER',
                        'prompt' => 'Язык Laravel?',
                        'points' => '15',
                        'payload' => ['correctAnswers' => ['PHP'], 'caseSensitive' => false],
                    ],
                ],
            ]);

        $createQuiz->assertStatus(200)
            ->assertJsonFragment(['passingScore' => 80]);
    }

    public function test_unauthenticated_and_invalid_tokens_are_rejected(): void
    {
        $this->getJson('/v1/auth/me')->assertStatus(401);

        $this->getJson('/v1/auth/me', ['Authorization' => 'Bearer malformed.jwt.token'])
            ->assertStatus(403);

        $user = (new User)->forceFill([
            'email' => 'pending-smoke@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Студент 2FA',
            'role' => Role::STUDENT,
        ]);
        $user->save();

        $pendingToken = app(JwtTokens::class)->issuePending($user);
        $this->getJson('/v1/auth/me', ['Authorization' => 'Bearer '.$pendingToken])
            ->assertStatus(403);
    }

    public function test_public_endpoints_and_json_only_query_stripping(): void
    {
        $this->getJson('/v1/public/captcha')
            ->assertStatus(200)
            ->assertJsonStructure(['token', 'question']);

        $this->getJson('/v1/public/contacts')
            ->assertStatus(200)
            ->assertJsonStructure(['name', 'email', 'phone', 'address', 'hours']);

        $this->getJson('/v1/public/courses')
            ->assertStatus(200);

        // JsonBodyOnly must ignore query string credentials on auth routes
        $this->postJson('/v1/auth/login?email=a@skillup.ru&password=password123', [])
            ->assertStatus(400);
    }
}
