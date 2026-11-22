<?php

namespace Tests\Feature;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use App\Services\CertificatePdf;
use App\Services\FileStorage;
use App\Services\QuizPublic;
use App\Services\Totp;
use App\Support\CourseAccess;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CertificateAndCourseFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
        Storage::fake('skillup');
        if (empty(config('app.key'))) {
            config()->set('app.key', 'base64:'.base64_encode(str_repeat('k', 32)));
        }
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        CourseAccess::flushCache();
        parent::tearDown();
    }

    public function test_registration_profile_and_password_change_flow(): void
    {
        // Reject invalid captcha on registration
        $this->postJson('/v1/auth/register', [
            'email' => 'student-flow@skillup.ru',
            'password' => 'SecretPass1',
            'fullName' => 'Иван Петров',
            'captchaToken' => 'bad.token.sig',
            'captchaAnswer' => '999',
        ])->assertStatus(400);

        // Solve real arithmetic captcha from /v1/public/captcha
        $captchaRes = $this->getJson('/v1/public/captcha')->assertStatus(200);
        $captchaToken = $captchaRes->json('token');
        $captchaAnswer = $this->solveCaptcha($captchaRes->json('question'));

        // Registration ignores requested role=ADMIN and forces STUDENT (D7)
        $reg = $this->postJson('/v1/auth/register', [
            'email' => '  Student-Flow@SkillUp.ru ',
            'password' => 'SecretPass1',
            'fullName' => 'Иван Петров',
            'role' => Role::ADMIN,
            'captchaToken' => $captchaToken,
            'captchaAnswer' => $captchaAnswer,
        ])->assertStatus(200);

        $token = $reg->json('token');
        $this->assertNotEmpty($token);
        $this->assertSame('student-flow@skillup.ru', $reg->json('user.email'));
        $this->assertSame(Role::STUDENT, $reg->json('user.role'));

        // Duplicate email registration returns 409
        $captchaRes2 = $this->getJson('/v1/public/captcha')->assertStatus(200);
        $this->postJson('/v1/auth/register', [
            'email' => 'student-flow@skillup.ru',
            'password' => 'SecretPass1',
            'fullName' => 'Дубль',
            'captchaToken' => $captchaRes2->json('token'),
            'captchaAnswer' => $this->solveCaptcha($captchaRes2->json('question')),
        ])->assertStatus(409);

        // Profile read & update; student cannot set bio
        $authHeaders = ['Authorization' => 'Bearer '.$token];

        $this->getJson('/v1/auth/me', $authHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['email' => 'student-flow@skillup.ru', 'fullName' => 'Иван Петров']);

        $this->patchJson('/v1/auth/me', ['fullName' => 'Иван Сергеевич Петров'], $authHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['fullName' => 'Иван Сергеевич Петров']);

        $this->patchJson('/v1/auth/me', ['fullName' => 'Иван Сергеевич Петров', 'bio' => 'Студент'], $authHeaders)
            ->assertStatus(403);

        // Password change + verify old password rejected & new accepted
        $this->postJson('/v1/auth/change-password', [
            'currentPassword' => 'WrongOldPass',
            'newPassword' => 'NewSecret2',
        ], $authHeaders)->assertStatus(400);

        $this->postJson('/v1/auth/change-password', [
            'currentPassword' => 'SecretPass1',
            'newPassword' => 'NewSecret2',
        ], $authHeaders)->assertStatus(200)
            ->assertJson(['ok' => true]);

        $this->postJson('/v1/auth/login', [
            'email' => 'student-flow@skillup.ru',
            'password' => 'SecretPass1',
        ])->assertStatus(401);

        $this->postJson('/v1/auth/login', [
            'email' => 'student-flow@skillup.ru',
            'password' => 'NewSecret2',
        ])->assertStatus(200)
            ->assertJsonStructure(['token', 'user']);

        // Invalid token rejection
        $this->getJson('/v1/auth/me', ['Authorization' => 'Bearer invalid.jwt.value'])
            ->assertStatus(403);
    }

    public function test_two_factor_setup_enable_and_login_verification_flow(): void
    {
        $student = $this->createUser(Role::STUDENT, 'twofa-flow@skillup.ru', 'Сергей Волков');
        $token = $this->loginAndGetToken($student->email, 'password123');
        $authHeaders = ['Authorization' => 'Bearer '.$token];

        // 2FA setup returns QR PNG data URI & base32 secret
        $setup = $this->postJson('/v1/auth/2fa/setup', [], $authHeaders)
            ->assertStatus(200)
            ->assertJsonStructure(['qr', 'secret']);

        $secret = $setup->json('secret');
        $this->assertSame(0, strpos((string) $setup->json('qr'), 'data:image/png;base64,'));

        $this->postJson('/v1/auth/2fa/enable', ['code' => '000000'], $authHeaders)
            ->assertStatus(400);

        /** @var Totp $totp */
        $totp = app(Totp::class);
        $now = time();
        $enableCode = $totp->codeAt($secret, $now - 30);

        $this->postJson('/v1/auth/2fa/enable', ['code' => $enableCode], $authHeaders)
            ->assertStatus(200)
            ->assertJson(['ok' => true]);

        // Login now yields pendingToken (rejected as regular Bearer token)
        $login2fa = $this->postJson('/v1/auth/login', [
            'email' => 'twofa-flow@skillup.ru',
            'password' => 'password123',
        ])->assertStatus(200)
            ->assertJson(['requires2fa' => true]);

        $pendingToken = $login2fa->json('pendingToken');
        $this->assertNotEmpty($pendingToken);

        $this->getJson('/v1/auth/me', ['Authorization' => 'Bearer '.$pendingToken])
            ->assertStatus(403);

        // Complete 2FA login using a distinct TOTP step (+30s) in the valid window
        $loginCode = $totp->codeAt($secret, $now + 30);
        if ($loginCode === $enableCode) {
            $loginCode = $totp->codeAt($secret, $now);
        }

        $verified = $this->postJson('/v1/auth/2fa/verify-login', [
            'pendingToken' => $pendingToken,
            'code' => $loginCode,
        ])->assertStatus(200)
            ->assertJsonStructure(['token', 'user']);

        $this->assertTrue((bool) $verified->json('user.is2faEnabled'));

        // Replaying the same TOTP step must be rejected
        $this->postJson('/v1/auth/2fa/verify-login', [
            'pendingToken' => $pendingToken,
            'code' => $loginCode,
        ])->assertStatus(400);
    }

    public function test_course_learning_assignment_grading_and_quiz_xp_flow(): void
    {
        $teacher = $this->createUser(Role::TEACHER, 'flow-teacher@skillup.ru', 'Преподаватель Курса');
        $student = $this->createUser(Role::STUDENT, 'flow-student@skillup.ru', 'Анна Смирнова');
        $teacherHeaders = ['Authorization' => 'Bearer '.$this->loginAndGetToken($teacher->email, 'password123')];
        $studentHeaders = ['Authorization' => 'Bearer '.$this->loginAndGetToken($student->email, 'password123')];

        // 1. Teacher creates course -> module -> 2 lessons
        $courseRes = $this->postJson('/v1/courses', [
            'title' => 'PHP 7.4 и Laravel',
            'description' => 'Полный курс по разработке',
            'track' => 1,
        ], $teacherHeaders)->assertStatus(200);
        $courseId = $courseRes->json('id');

        $moduleRes = $this->postJson('/v1/courses/'.$courseId.'/modules', [
            'title' => 'Модуль 1: Основы',
            'orderNum' => 1,
        ], $teacherHeaders)->assertStatus(200);
        $moduleId = $moduleRes->json('id');

        $lesson1Id = $this->postJson('/v1/modules/'.$moduleId.'/lessons', [
            'title' => 'Урок 1: Маршруты',
            'content' => 'Теория маршрутизации',
            'orderNum' => 1,
        ], $teacherHeaders)->assertStatus(200)->json('id');

        $lesson2Id = $this->postJson('/v1/modules/'.$moduleId.'/lessons', [
            'title' => 'Урок 2: Контроллеры',
            'content' => 'Теория контроллеров',
            'orderNum' => 2,
        ], $teacherHeaders)->assertStatus(200)->json('id');

        // 2. Teacher creates assignment and multi-question quiz on Lesson 1
        $assignmentId = $this->postJson('/v1/lessons/'.$lesson1Id.'/assignments', [
            'title' => 'Домашнее задание 1',
            'description' => 'Напишите контроллер',
            'maxScore' => 100,
        ], $teacherHeaders)->assertStatus(200)->json('id');

        $quizRes = $this->postJson('/v1/lessons/'.$lesson1Id.'/quizzes', [
            'title' => 'Итоговый тест урока 1',
            'passingScore' => 70,
            'questions' => [
                [
                    'type' => 'SINGLE_CHOICE',
                    'prompt' => 'Какой метод отвечает за GET?',
                    'points' => 5,
                    'payload' => [
                        'options' => [
                            ['id' => 'a', 'text' => 'Route::get', 'isCorrect' => true],
                            ['id' => 'b', 'text' => 'Route::post', 'isCorrect' => false],
                        ],
                    ],
                ],
                [
                    'type' => 'OPEN_ANSWER',
                    'prompt' => 'Фреймворк курса?',
                    'points' => 5,
                    'payload' => ['correctAnswers' => ['Laravel'], 'caseSensitive' => false],
                ],
                [
                    'type' => 'MATCHING',
                    'prompt' => 'Сопоставьте команды',
                    'points' => 10,
                    'payload' => [
                        'matchingPairs' => [
                            ['leftId' => 'l1', 'leftText' => 'Миграции', 'rightId' => 'r1', 'rightText' => 'migrate'],
                            ['leftId' => 'l2', 'leftText' => 'Сиды', 'rightId' => 'r2', 'rightText' => 'db:seed'],
                        ],
                    ],
                ],
            ],
        ], $teacherHeaders)->assertStatus(200);
        $quizId = $quizRes->json('id');

        // 3. Student enrolls (idempotently) and reads sanitized lesson
        $this->postJson('/v1/courses/'.$courseId.'/enroll', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['courseId' => $courseId, 'progress' => 0]);

        $this->postJson('/v1/courses/'.$courseId.'/enroll', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['courseId' => $courseId]);

        $lessonView = $this->getJson('/v1/lessons/'.$lesson1Id, $studentHeaders)
            ->assertStatus(200);

        $sanitizedQuestions = $lessonView->json('quizzes.0.questions');
        $this->assertCount(3, $sanitizedQuestions);
        $this->assertArrayNotHasKey('correctAnswers', $sanitizedQuestions[1]['payload']);
        $this->assertArrayNotHasKey('isCorrect', $sanitizedQuestions[0]['payload']['options'][0]);

        // 4. Student completes Lesson 1 -> 50% progress, +10 XP (idempotent on repeat)
        $this->postJson('/v1/lessons/'.$lesson1Id.'/complete', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJson(['ok' => true, 'alreadyDone' => false, 'rewardXp' => 10]);

        $this->postJson('/v1/lessons/'.$lesson1Id.'/complete', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJson(['ok' => true, 'alreadyDone' => true, 'rewardXp' => 0]);

        $enrollment = Enrollment::query()->where('user_id', $student->id)->where('course_id', $courseId)->first();
        $this->assertSame(50, (int) $enrollment->progress);

        // 5. Student submits assignment; Teacher views & grades it; Student receives notification
        $submissionRes = $this->postJson('/v1/assignments/'.$assignmentId.'/submit', [
            'content' => 'Решение задания по контроллерам',
        ], $studentHeaders)->assertStatus(200)
            ->assertJsonFragment(['status' => 'SUBMITTED']);
        $submissionId = $submissionRes->json('id');

        $this->getJson('/v1/courses/'.$courseId.'/assignments', $teacherHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['id' => $submissionId]);

        $this->postJson('/v1/submissions/'.$submissionId.'/grade', [
            'score' => 95,
            'feedback' => 'Отличная работа',
        ], $teacherHeaders)->assertStatus(200)
            ->assertJsonFragment(['status' => 'GRADED', 'score' => 95, 'feedback' => 'Отличная работа']);

        $this->getJson('/v1/me/notifications', $studentHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['type' => 'ASSIGNMENT_GRADED']);

        // 6. Student submits quiz using opaque matching IDs from sanitized payload
        $q1Id = $sanitizedQuestions[0]['id'];
        $q2Id = $sanitizedQuestions[1]['id'];
        $q3Id = $sanitizedQuestions[2]['id'];

        $submitQuiz = $this->postJson('/v1/quizzes/'.$quizId.'/submit', [
            'answers' => [
                $q1Id => ['selectedOptionIds' => ['a']],
                $q2Id => ['textAnswer' => 'laravel'],
                $q3Id => [
                    'matchingAnswers' => [
                        [
                            'leftId' => QuizPublic::opaqueId($q3Id, 'l', 'l1'),
                            'rightId' => QuizPublic::opaqueId($q3Id, 'r', 'r1'),
                        ],
                        [
                            'leftId' => QuizPublic::opaqueId($q3Id, 'l', 'l2'),
                            'rightId' => QuizPublic::opaqueId($q3Id, 'r', 'r2'),
                        ],
                    ],
                ],
            ],
        ], $studentHeaders)->assertStatus(200);

        $submitQuiz->assertJson([
            'totalEarnedPoints' => 20,
            'maxPossiblePoints' => 20,
            'percentage' => 100,
            'passed' => true,
            'passingScore' => 70,
            'rewardXp' => 80, // 20 points * 4 XP/point
        ]);

        // Verify rating/me reflects 10 (lesson) + 80 (quiz) = 90 XP
        $this->getJson('/v1/rating/me', $studentHeaders)
            ->assertStatus(200)
            ->assertJsonPath('xp.lessons', 10)
            ->assertJsonPath('xp.quizzes', 80)
            ->assertJsonPath('xp.total', 90);

        // 7. Student completes Lesson 2 -> 100% progress & completed=true
        $this->postJson('/v1/lessons/'.$lesson2Id.'/complete', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJson(['ok' => true, 'alreadyDone' => false, 'rewardXp' => 10]);

        $enrollment->refresh();
        $this->assertSame(100, (int) $enrollment->progress);
        $this->assertTrue((bool) $enrollment->completed);
    }

    public function test_certificate_sync_issuance_idempotency_public_verify_and_qr_url(): void
    {
        $teacher = $this->createUser(Role::TEACHER, 'cert-teacher@skillup.ru', 'Преподаватель Сертификатов');
        $student = $this->createUser(Role::STUDENT, 'cert-student@skillup.ru', 'Мария Соколова');
        $studentHeaders = ['Authorization' => 'Bearer '.$this->loginAndGetToken($student->email, 'password123')];

        $course = (new Course)->forceFill([
            'title' => 'Архитектура веб-сервисов',
            'teacher_id' => $teacher->id,
        ]);
        $course->save();

        // Not enrolled -> 404
        $this->postJson('/v1/courses/'.$course->id.'/certificate', [], $studentHeaders)
            ->assertStatus(404);

        // Enrolled with progress < 100 -> 400
        $enrollment = (new Enrollment)->forceFill([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'progress' => 99,
            'completed' => false,
        ]);
        $enrollment->save();

        $this->postJson('/v1/courses/'.$course->id.'/certificate', [], $studentHeaders)
            ->assertStatus(400)
            ->assertJsonFragment(['error' => 'Курс ещё не завершён']);

        // Reach 100% progress and configure public_url for QR generation
        $enrollment->forceFill(['progress' => 100, 'completed' => true])->save();
        config()->set('skillup.public_url', 'https://academy.skillup.test/');
        $this->assertSame('https://academy.skillup.test/', config('skillup.public_url'));

        // Synchronous issuance returns certificate payload immediately
        $issue1 = $this->postJson('/v1/courses/'.$course->id.'/certificate', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJsonStructure(['id', 'userId', 'courseId', 'certificateCode', 'issuedAt', 'pdfS3Url']);

        $certId = $issue1->json('id');
        $code = $issue1->json('certificateCode');
        $pdfUrl = $issue1->json('pdfS3Url');
        $this->assertSame('/storage/certs/'.$code.'.pdf', $pdfUrl);

        // PDF exists on storage disk and is a valid PDF document
        $storageKey = 'certs/'.$code.'.pdf';
        $this->assertTrue(FileStorage::disk()->exists($storageKey));
        $pdfBytes = FileStorage::disk()->get($storageKey);
        $this->assertSame(0, strpos($pdfBytes, '%PDF-'));

        // Public storage route serves the PDF without authentication
        $this->get($pdfUrl)
            ->assertStatus(200);

        // Repeated issuance is idempotent: same record, no duplicate row
        $issue2 = $this->postJson('/v1/courses/'.$course->id.'/certificate', [], $studentHeaders)
            ->assertStatus(200);
        $this->assertSame($certId, $issue2->json('id'));
        $this->assertSame($code, $issue2->json('certificateCode'));
        $this->assertSame(1, Certificate::query()->where('user_id', $student->id)->where('course_id', $course->id)->count());

        // If PDF file was deleted on disk, re-issuing restores it seamlessly
        FileStorage::disk()->delete($storageKey);
        $this->assertFalse(FileStorage::disk()->exists($storageKey));
        $this->postJson('/v1/courses/'.$course->id.'/certificate', [], $studentHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['id' => $certId]);
        $this->assertTrue(FileStorage::disk()->exists($storageKey));

        // My certificates endpoint lists the certificate with course title
        $this->getJson('/v1/certificates', $studentHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['certificateCode' => $code, 'title' => 'Архитектура веб-сервисов']);

        // Public verification endpoint validates exact code and rejects unknown code
        $this->getJson('/v1/certificates/verify/'.$code)
            ->assertStatus(200)
            ->assertJson([
                'valid' => true,
                'student' => 'Мария Соколова',
                'course' => 'Архитектура веб-сервисов',
            ])
            ->assertJsonStructure(['valid', 'student', 'course', 'issuedAt']);

        $this->getJson('/v1/certificates/verify/NONEXISTENTCODE1')
            ->assertStatus(404);

        // Direct CertificatePdf render respects public_url -> app.url -> cors_origin fallback chain
        /** @var CertificatePdf $pdfService */
        $pdfService = app(CertificatePdf::class);
        config()->set('skillup.public_url', '');
        config()->set('app.url', 'https://fallback-app.skillup.test/');
        $fallbackPdf = $pdfService->render('Мария Соколова', 'Архитектура веб-сервисов', $code, Carbon::now('UTC'));
        $this->assertSame(0, strpos($fallbackPdf, '%PDF-'));

        config()->set('app.url', '');
        config()->set('skillup.cors_origin', 'https://cors-fallback.skillup.test');
        $corsFallbackPdf = $pdfService->render('Мария Соколова', 'Архитектура веб-сервисов', $code, Carbon::now('UTC'));
        $this->assertSame(0, strpos($corsFallbackPdf, '%PDF-'));
    }

    private function createUser(string $role, string $email, string $fullName): User
    {
        $user = (new User)->forceFill([
            'email' => $email,
            'password_hash' => Passwords::hash('password123'),
            'full_name' => $fullName,
            'role' => $role,
        ]);
        $user->save();

        return $user;
    }

    private function loginAndGetToken(string $email, string $password): string
    {
        $res = $this->postJson('/v1/auth/login', [
            'email' => $email,
            'password' => $password,
        ])->assertStatus(200);

        return (string) $res->json('token');
    }

    private function solveCaptcha(string $question): string
    {
        if (preg_match('/(-?\d+)\s*([+\x{2212}\-\x{00D7}*])\s*(-?\d+)/u', $question, $m) !== 1) {
            $this->fail('Unexpected captcha question format: '.$question);
        }
        $a = (int) $m[1];
        $op = $m[2];
        $b = (int) $m[3];
        if ($op === '+') {
            return (string) ($a + $b);
        }
        if ($op === '-' || $op === "\u{2212}") {
            return (string) ($a - $b);
        }

        return (string) ($a * $b);
    }
}
