<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdminPublicController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AssignmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CertificateController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\ForumController;
use App\Http\Controllers\Api\LabController;
use App\Http\Controllers\Api\LessonController;
use App\Http\Controllers\Api\MaterialController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\QuizCatalogController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\RatingController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\VideoController;
use App\Http\Controllers\Api\WebinarController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\StorageController;
use Illuminate\Support\Facades\Route;

/*
 * API SkillUp. Пути и методы совпадают с Node-бэкендом (docs/inventory/*.md):
 * всё под /v1, авторизация — /v1/auth, админка — /v1/admin, проверка живости — /health.
 * Маршруты добавляются по блокам переноса (docs/PHP_DESIGN.md, раздел 11).
 */

Route::get('/health', HealthController::class);

// Блок 2.5: раздача файлов с проверкой прав или подписи (R4); сертификаты по коду открыты.
Route::get('/storage/{path}', [StorageController::class, 'show'])->where('path', '.+')->name('storage.file');

Route::prefix('v1')->group(function (): void {

    // Блок 2.2: вход, регистрация, 2FA, профиль (backend/src/routes/auth.ts).
    Route::prefix('auth')->middleware('json-only')->controller(AuthController::class)->group(function (): void {
        Route::post('register', 'register')->middleware('throttle:register');
        Route::post('login', 'login')->middleware('throttle:login');
        Route::post('2fa/verify-login', 'verifyLogin')->middleware('throttle:two-factor');

        Route::middleware('jwt')->group(function (): void {
            Route::get('me', 'me');
            Route::patch('me', 'updateMe');
            Route::post('change-password', 'changePassword')->middleware('throttle:two-factor');
            Route::post('2fa/setup', 'setupTwoFactor');
            Route::post('2fa/enable', 'enableTwoFactor')->middleware('throttle:two-factor');
        });
    });

    // Публичная часть без входа (ТЗ FR-29…FR-34): каталог, преподаватели, отзывы, контакты, капча; формы — с капчей и лимитом.
    Route::prefix('public')->controller(PublicController::class)->group(function (): void {
        Route::middleware('throttle:public-read')->group(function (): void {
            Route::get('captcha', 'captcha');
            Route::get('contacts', 'contacts');
            Route::get('courses', 'courses');
            Route::get('courses/{id}', 'course')->whereUuid('id');
            Route::get('teachers', 'teachers');
            Route::get('teachers/{id}', 'teacher')->whereUuid('id');
            Route::get('reviews', 'reviews');
            // Справочник категорий и классификаторов (ПР №16): дерево для фильтров каталога.
            Route::get('categories', [CategoryController::class, 'index']);
        });
        Route::post('applications', 'apply')->middleware(['json-only', 'throttle:public-form']);
        Route::post('support/tickets', 'createTicket')->middleware(['json-only', 'throttle:public-form']);
        Route::get('support/tickets/{token}', 'ticket')->where('token', '[0-9a-f]{40}')->middleware('throttle:public-read');
        Route::post('support/tickets/{token}/messages', 'ticketMessage')->where('token', '[0-9a-f]{40}')->middleware(['json-only', 'throttle:support-message']);
    });

    // Администратор и публичная часть (ТЗ FR-29, FR-30, FR-32): GET читает ?status из строки запроса, поэтому json-only только на записи.
    Route::prefix('admin')->middleware(['jwt', 'role:ADMIN'])->controller(AdminPublicController::class)->group(function (): void {
        Route::get('applications', 'applications');
        Route::get('reviews', 'reviews');
        Route::get('support/tickets', 'tickets');
        Route::get('support/tickets/{id}', 'ticket')->whereUuid('id');
        Route::middleware('json-only')->group(function (): void {
            Route::patch('applications/{id}', 'setApplicationStatus')->whereUuid('id');
            Route::patch('reviews/{id}', 'setReviewStatus')->whereUuid('id');
            Route::delete('reviews/{id}', 'deleteReview')->whereUuid('id');
            Route::post('support/tickets/{id}/messages', 'reply')->whereUuid('id');
            Route::patch('support/tickets/{id}', 'setTicketStatus')->whereUuid('id');
        });
    });

    // Блок 2.2: администрирование (backend/src/routes/admin.ts). Весь раздел — только ADMIN.
    // GET users и GET отчёты/категории/настройки идут без json-only, чтобы не стирать query-параметры (?page=, ?from=, ?to=, ?reason=).
    Route::prefix('admin')->middleware(['jwt', 'role:ADMIN'])->controller(AdminController::class)->group(function (): void {
        Route::get('users', 'users');
        Route::get('categories', [CategoryController::class, 'adminIndex']);
        Route::get('reports', [ReportController::class, 'index']);
        Route::get('reports/{code}', [ReportController::class, 'show']);
        Route::get('reports/{code}/download/{format}', [ReportController::class, 'download'])
            ->where('format', 'pdf|docx|xlsx|csv|json|xml');
        Route::get('reports/{code}/archive', [ReportController::class, 'archive']);
        Route::get('settings', [SettingsController::class, 'index']);
        Route::middleware('json-only')->group(function (): void {
            Route::post('users', 'createUser');
            Route::patch('users/{id}/role', 'updateRole');
            Route::patch('users/{id}/2fa', 'updateTwoFactor');
            Route::get('audit', 'audit');

            // Категории и классификаторы (ПР №16): управление справочником.
            Route::post('categories', [CategoryController::class, 'store']);
            Route::patch('categories/{id}', [CategoryController::class, 'update'])->whereUuid('id');
            Route::delete('categories/{id}', [CategoryController::class, 'destroy'])->whereUuid('id');

            // Системные параметры отчётности (ПР №16): организация, подписант, нормативный документ.
            Route::patch('settings', [SettingsController::class, 'update']);
        });
    });

    // Списки курсов с опциональной пагинацией (?page=&per_page=): без json-only, чтобы читать query-параметры.
    Route::middleware('jwt')->group(function (): void {
        Route::get('courses', [CourseController::class, 'index']);
        Route::get('me/courses', [DashboardController::class, 'courses']);
    });

    // Отчёты для преподавателя и администратора (без json-only, чтобы читать ?from=&to=&reason=).
    Route::prefix('reports')->middleware(['jwt', 'role:TEACHER,ADMIN'])->controller(ReportController::class)->group(function (): void {
        Route::get('', 'index');
        Route::get('{code}', 'show');
        Route::get('{code}/download/{format}', 'download')
            ->where('format', 'pdf|docx|xlsx|csv|json|xml');
        Route::get('{code}/archive', 'archive');
    });

    // Блок 2.3: курсы, уроки, прогресс, форум, расписание (backend/src/routes/api.ts).
    Route::middleware(['json-only', 'jwt'])->group(function (): void {
        Route::get('courses/{id}', [CourseController::class, 'show']);
        Route::post('courses/{id}/enroll', [CourseController::class, 'enroll']);
        Route::post('courses/{id}/reviews', [ReviewController::class, 'store'])->middleware('throttle:public-form');
        Route::get('me/enrollments', [CourseController::class, 'myEnrollments']);
        Route::get('lessons/{id}', [LessonController::class, 'show']);

        // Блок 2.9: видео, ключ HLS, субтитры (videos.ts, api.ts).
        Route::get('lessons/{id}/video', [VideoController::class, 'status']);
        Route::get('videos/key/{lessonId}', [VideoController::class, 'key']);
        Route::get('videos/{lessonId}/playlist.m3u8', [VideoController::class, 'playlist'])->whereUuid('lessonId')->middleware('throttle:video-playlist');
        Route::get('media/capabilities', [VideoController::class, 'capabilities']);

        Route::post('lessons/{id}/complete', [LessonController::class, 'complete']);
        Route::get('forum/{courseId}', [ForumController::class, 'index']);
        Route::post('forum/{courseId}', [ForumController::class, 'store']);
        Route::post('forum/thread/{threadId}/posts', [ForumController::class, 'reply']);
        Route::get('schedule', [ScheduleController::class, 'index']);

        Route::post('quizzes/{id}/submit', [QuizController::class, 'submit'])->middleware('throttle:quiz-submit');

        // Блок 2.5: задания и материалы (assignments.ts, materials.ts).
        Route::get('lessons/{id}/assignments', [AssignmentController::class, 'forLesson']);
        Route::get('assignments/{id}/my-submission', [AssignmentController::class, 'mySubmission']);
        Route::get('me/assignments', [AssignmentController::class, 'mine']);
        Route::get('lessons/{id}/materials', [MaterialController::class, 'index']);

        // Блок 2.7: кабинет, события, практика, уведомления, рейтинг.
        Route::get('me/dashboard', [DashboardController::class, 'dashboard']);
        Route::get('lessons/{id}/note', [DashboardController::class, 'note']);
        Route::put('lessons/{id}/note', [DashboardController::class, 'saveNote']);
        Route::get('me/preferences', [DashboardController::class, 'preferences']);
        Route::patch('me/preferences', [DashboardController::class, 'updatePreferences']);
        Route::get('events', [EventController::class, 'index']);
        Route::post('events/{id}/rsvp', [EventController::class, 'rsvp']);
        Route::get('lab/tasks', [LabController::class, 'tasks']);
        Route::post('lab/tasks/{code}/check', [LabController::class, 'check'])->middleware('throttle:lab');
        Route::post('lab/tasks/{code}/complete', [LabController::class, 'complete'])->middleware('throttle:lab');
        Route::get('me/notifications', [NotificationController::class, 'index']);
        Route::get('me/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('notifications/{id}/read', [NotificationController::class, 'read']);
        Route::post('me/notifications/read-all', [NotificationController::class, 'readAll']);
        Route::get('rating/me', [RatingController::class, 'me']);
        Route::get('rating', [RatingController::class, 'index']);
        Route::post('me/activity', [RatingController::class, 'activity']);

        // Блок 2.8: вебинары, HTTP-часть (webinars.ts). Чат — отдельный процесс (/ws).
        Route::get('webinars', [WebinarController::class, 'index']);
        Route::get('webinars/{id}', [WebinarController::class, 'show']);
        Route::get('webinars/{id}/token', [WebinarController::class, 'token']);
        Route::post('webinars/{id}/attendance', [WebinarController::class, 'attendance']);
        Route::post('webinars/{id}/attendance/leave', [WebinarController::class, 'leave']);
        Route::get('webinars/{id}/poll', [WebinarController::class, 'poll']);
        Route::post('webinars/{id}/poll', [WebinarController::class, 'vote']);
        Route::get('webinars/{id}/messages', [WebinarController::class, 'messages']);
        Route::get('webinars/{id}/recording', [WebinarController::class, 'recording']);

        // Блок 2.6: сертификаты (api.ts).
        Route::post('courses/{id}/certificate', [CertificateController::class, 'issue']);
        Route::get('certificates', [CertificateController::class, 'index']);

        Route::middleware('role:TEACHER,ADMIN')->group(function (): void {
            Route::post('courses', [CourseController::class, 'store']);
            Route::post('courses/{id}/modules', [CourseController::class, 'storeModule']);
            Route::post('modules/{id}/lessons', [LessonController::class, 'store']);
            Route::delete('lessons/{id}/video', [VideoController::class, 'destroy']);
            Route::post('lessons/{id}/video/subtitles/generate', [VideoController::class, 'generateSubtitles'])->middleware('throttle:video-upload');
            Route::post('forum/thread/{threadId}/resolve', [ForumController::class, 'resolve']);
            Route::post('lessons/{id}/quizzes', [QuizController::class, 'store']);
            Route::post('lessons/{id}/assignments', [AssignmentController::class, 'store']);
            Route::get('courses/{id}/assignments', [AssignmentController::class, 'forCourse']);
            Route::post('courses/{id}/assignments/auto-grade', [AssignmentController::class, 'autoGradeCourse']);
            Route::post('submissions/{id}/grade', [AssignmentController::class, 'grade']);
            Route::delete('assignments/{id}', [AssignmentController::class, 'destroy']);
            Route::delete('materials/{id}', [MaterialController::class, 'destroy']);
            Route::get('analytics/course/{id}', [AnalyticsController::class, 'course']);
            Route::get('analytics/overview', [AnalyticsController::class, 'overview']);
            Route::post('events', [EventController::class, 'store']);
            Route::post('webinars', [WebinarController::class, 'store']);
            Route::post('webinars/{id}/live', [WebinarController::class, 'live']);
            Route::get('webinars/{id}/report', [WebinarController::class, 'report']);
            Route::delete('webinars/{id}/recording', [WebinarController::class, 'deleteRecording']);
            Route::delete('events/{id}', [EventController::class, 'destroy']);
        });
    });

    // Загрузки файлов (multipart): без json-only, поля формы читаются из тела запроса.
    Route::middleware('jwt')->group(function (): void {
        // Аватар профиля (ПР №16): файл в multipart, поэтому вне группы auth с json-only.
        Route::post('auth/me/avatar', [AuthController::class, 'uploadAvatar'])->middleware('throttle:30,1');
        Route::delete('auth/me/avatar', [AuthController::class, 'deleteAvatar']);
        // Импорт исходных данных для отчётов (ПР №16): файл в multipart, только администратор.
        Route::post('admin/reports/import', [ReportController::class, 'import'])->middleware('role:ADMIN');
        Route::post('assignments/{id}/submit', [AssignmentController::class, 'submit']);
        Route::post('lessons/{id}/materials', [MaterialController::class, 'store'])->middleware('role:TEACHER,ADMIN');
        Route::post('lessons/{id}/video', [VideoController::class, 'upload'])->middleware(['role:TEACHER,ADMIN', 'throttle:video-upload']);
        Route::post('lessons/{id}/video/subtitles', [VideoController::class, 'uploadSubtitles'])->middleware('role:TEACHER,ADMIN');
        Route::post('webinars/{id}/recording', [WebinarController::class, 'uploadRecording'])->middleware('role:TEACHER,ADMIN');
    });

    // Публичная проверка сертификата по коду: без токена, с ограничением частоты (R11).
    Route::get('certificates/verify/{code}', [CertificateController::class, 'verify'])->middleware('throttle:verify');

    // Блок 3: ключ HLS по короткоживущей подписанной ссылке из плейлиста (без токена в заголовке; права проверяются по подписи).
    Route::get('videos/key-signed/{lessonId}', [VideoController::class, 'signedKey'])->whereUuid('lessonId')->middleware('throttle:video-key')->name('video.key.signed');

    // Блок 2.4: «Тесты» (dashboard.ts). Без json-only: ?limit читается из строки запроса, как в Node.
    Route::middleware('jwt')->group(function (): void {
        Route::get('me/quizzes', [QuizCatalogController::class, 'index']);
        Route::get('me/quiz-attempts', [QuizCatalogController::class, 'attempts']);
        Route::get('me/quizzes/{id}', [QuizCatalogController::class, 'show']);
    });

    // Блок 2.9.
});
