<?php

use App\Jobs\ProcessVideo;
use App\Models\Lesson;
use App\Models\User;
use App\Models\VideoKey;
use App\Services\FileStorage;
use App\Services\VideoPipeline;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;

/*
 * Блок 2.9: видео урока, HLS-шифрование, ключ, субтитры, раздача /storage/videos. Очередь в тестах синхронная,
 * ffmpeg настоящий (тесты, которым он нужен, пропускаются без него). Хелперы makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

beforeEach(function () {
    Storage::fake('skillup');
    Cache::flush();
});

/** Курс с уроком, владелец, записанный студент и посторонний. */
function videoSetup(): array
{
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);

    return [$teacher, $course, $lessons[0], $student, User::factory()->create()];
}

/** Двухсекундный ролик с звуком (создаётся один раз за прогон). */
function sampleVideo(): string
{
    static $path = null;
    if ($path === null) {
        $path = sys_get_temp_dir().DIRECTORY_SEPARATOR.'skillup-sample-'.getmypid().'.mp4';
        $p = new Process(['ffmpeg', '-nostdin', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=2:size=160x120:rate=10', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', $path], null, null, null, 120);
        $p->run();
    }

    return $path;
}

function ffmpegPresent(): bool
{
    return VideoPipeline::available('ffmpeg') && VideoPipeline::available('ffprobe');
}

function videoFile(string $name = 'lesson.mp4', ?string $content = null): UploadedFile
{
    if ($content !== null) {
        $tmp = tempnam(sys_get_temp_dir(), 'vid');
        file_put_contents($tmp, $content);

        return new UploadedFile($tmp, $name, null, null, true);
    }

    return new UploadedFile(sampleVideo(), $name, 'video/mp4', null, true);
}

function postVideo(User $user, string $lessonId, ?UploadedFile $file)
{
    return test()->post("/v1/lessons/{$lessonId}/video", $file ? ['file' => $file] : [], bearer($user) + ['Accept' => 'application/json']);
}

function postVtt(User $user, string $lessonId, string $content, string $name = 'subs.vtt')
{
    $tmp = tempnam(sys_get_temp_dir(), 'vtt');
    file_put_contents($tmp, $content);

    return test()->post("/v1/lessons/{$lessonId}/video/subtitles", ['file' => new UploadedFile($tmp, $name, 'text/vtt', null, true)], bearer($user) + ['Accept' => 'application/json']);
}

it('загрузка: проверки порядка и прав — нет файла 400, нет урока 404, студент и чужой преподаватель 403, не видео 400, без токена 401', function () {
    [$teacher, , $lesson, $student] = videoSetup();
    $other = User::factory()->teacher()->create();
    $url = "/v1/lessons/{$lesson->id}/video";

    postVideo($teacher, $lesson->id, null)->assertStatus(400)->assertJson(['error' => 'Файл видео не загружен']);
    postVideo($teacher, '01900000-0000-7000-8000-000000000000', videoFile())->assertStatus(404);
    postVideo($student, $lesson->id, videoFile())->assertStatus(403);
    postVideo($other, $lesson->id, videoFile())->assertStatus(403);
    postVideo($teacher, $lesson->id, videoFile('notes.txt', 'x'))->assertStatus(400);
    postVideo($teacher, $lesson->id, videoFile('shell.php', 'x'))->assertStatus(400);
    $this->postJson($url, [])->assertStatus(401);
    expect(Lesson::query()->find($lesson->id)->video_status)->toBe('NONE');
});

it('файл с видеорасширением, но не видео, получает FAILED с понятным текстом', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , $lesson] = videoSetup();

    postVideo($teacher, $lesson->id, videoFile('fake.mp4', "#EXTM3U\n#EXTINF:1,\nfile:///etc/passwd\n"))->assertStatus(202);

    $row = Lesson::query()->find($lesson->id);
    expect($row->video_status)->toBe('FAILED')->and($row->video_error)->toContain('не распознан как видео')->and($row->hls_playlist_url)->toBeNull();
});

it('загрузка → HLS: статус READY, плейлист с ключом и случайным IV, сегменты в хранилище, ключ только в базе и зашифрован', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , $lesson] = videoSetup();

    $this->travel(0);
    postVideo($teacher, $lesson->id, videoFile('Мой урок.MP4'))->assertStatus(202)->assertExactJson(['status' => 'PROCESSING']);

    $row = Lesson::query()->find($lesson->id);
    expect($row->video_status)->toBe('READY')->and($row->video_error)->toBe('HLS-транскодинг завершён (шифрование AES-128).')
        ->and($row->hls_playlist_url)->toMatch("#^/storage/videos/{$lesson->id}/hls-[a-z0-9]{8}/index\\.m3u8$#")
        ->and($row->video_url)->toStartWith("/storage/videos/{$lesson->id}/");
    $playlistKey = FileStorage::keyFromUrl($row->hls_playlist_url);
    $playlist = FileStorage::disk()->get($playlistKey);
    expect($playlist)->toContain('#EXT-X-KEY:METHOD=AES-128,URI="/v1/videos/key/'.$lesson->id.'"')->and($playlist)->toMatch('/IV=0x[0-9a-f]{32}/i')
        ->and(FileStorage::disk()->allFiles(dirname($playlistKey)))->toContain(dirname($playlistKey).'/segment_000.ts');
    foreach (FileStorage::disk()->allFiles("videos/{$lesson->id}") as $file) {
        expect($file)->not->toContain('enc.key')->and($file)->not->toContain('keyinfo');
    }

    $key = VideoKey::query()->where('lesson_id', $lesson->id)->get();
    expect($key)->toHaveCount(1)->and(strlen(hex2bin($key[0]->key_hex)))->toBe(16)
        ->and(\Illuminate\Support\Facades\DB::table('video_keys')->where('lesson_id', $lesson->id)->value('key_hex'))->not->toContain($key[0]->key_hex);
});

it('ключ HLS: 16 байт записанному, владельцу и администратору; посторонний 403; нет урока и нет ключа 404', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , $lesson, $student, $outsider] = videoSetup();
    $other = User::factory()->teacher()->create();
    $url = "/v1/videos/key/{$lesson->id}";
    $this->getJson($url, bearer($student))->assertStatus(404)->assertJson(['error' => 'Ключ не найден']);

    postVideo($teacher, $lesson->id, videoFile())->assertStatus(202);
    $expected = hex2bin(VideoKey::query()->where('lesson_id', $lesson->id)->first()->key_hex);

    foreach ([$student, $teacher, User::factory()->admin()->create()] as $viewer) {
        $res = $this->get($url, bearer($viewer))->assertOk();
        expect($res->getContent())->toBe($expected)->and($res->headers->get('Content-Type'))->toBe('application/octet-stream')
            ->and($res->headers->get('Cache-Control'))->toContain('no-store');
    }
    $this->getJson($url, bearer($outsider))->assertStatus(403)->assertJson(['error' => 'Ключ для этого видео выдан не вам']);
    $this->getJson($url, bearer($other))->assertStatus(403);
    $this->getJson("/v1/videos/key/01900000-0000-7000-8000-000000000000", bearer($student))->assertStatus(404)->assertJson(['error' => 'Видео не найдено']);
    $this->getJson($url)->assertStatus(401);
});

it('защита видео: плейлист собирает приложение — сегменты и ключ с подписями; студент без подписи сегмент не скачает, владелец — может', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , $lesson, $student, $outsider] = videoSetup();
    postVideo($teacher, $lesson->id, videoFile())->assertStatus(202);
    $row = Lesson::query()->find($lesson->id);
    $url = "/v1/videos/{$lesson->id}/playlist.m3u8";
    $rawSegment = '/storage/'.dirname(FileStorage::keyFromUrl($row->hls_playlist_url)).'/segment_000.ts';

    foreach ([$student, $teacher] as $viewer) {
        $p = $this->get($url, bearer($viewer))->assertOk();
        expect($p->headers->get('Content-Type'))->toBe('application/vnd.apple.mpegurl')->and($p->headers->get('Cache-Control'))->toContain('no-store');
        $body = $p->getContent();
        expect($body)->toContain("URI=\"/v1/videos/key-signed/{$lesson->id}?")->toContain("u={$viewer->id}")->toMatch('#\n/storage/videos/'.$lesson->id.'/hls-[a-z0-9]{8}/segment_000\.ts\?expires=\d+&signature=[0-9a-f]+#')
            ->and($body)->not->toContain('index.m3u8');
    }
    $this->get($url, bearer($outsider))->assertStatus(403);
    $this->getJson($url)->assertStatus(401);
    $this->getJson('/v1/videos/01900000-0000-7000-8000-000000000000/playlist.m3u8', bearer($student))->assertStatus(404);

    // Сегмент по подписи из плейлиста открывается и без токена; студенту с одним токеном напрямую он закрыт, владельцу — открыт.
    preg_match('#\n(/storage/videos/[^\s]+segment_000\.ts\?[^\s]+)#', $this->get($url, bearer($student))->getContent(), $m);
    $this->get($m[1])->assertOk();
    $this->get($rawSegment, bearer($student))->assertStatus(403);
    $this->get($rawSegment, bearer($teacher))->assertOk();
    $this->get($rawSegment)->assertStatus(401);

    // Исходник: владельцу можно, студенту нельзя, пока есть защищённый HLS.
    $this->get($row->video_url, bearer($teacher))->assertOk();
    $this->get($row->video_url, bearer($student))->assertStatus(403);
});

it('защита видео: подписанный ключ — 16 байт без токена, привязан к пользователю, живёт недолго, не работает после отчисления и при подделке', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, $course, $lesson, $student] = videoSetup();
    postVideo($teacher, $lesson->id, videoFile())->assertStatus(202);
    $expected = hex2bin(VideoKey::query()->where('lesson_id', $lesson->id)->first()->key_hex);
    preg_match('#URI="([^"]+)"#', $this->get("/v1/videos/{$lesson->id}/playlist.m3u8", bearer($student))->getContent(), $m);
    $keyUrl = $m[1];

    $ok = $this->get($keyUrl)->assertOk();
    expect($ok->getContent())->toBe($expected)->and($ok->headers->get('Cache-Control'))->toContain('no-store');

    // Подделка: чужой пользователь в ссылке, изменённая подпись.
    $this->get(preg_replace('/u=[^&]+/', 'u='.User::factory()->create()->id, $keyUrl))->assertStatus(403);
    $this->get(preg_replace('/signature=[0-9a-f]+/', 'signature=deadbeef', $keyUrl))->assertStatus(403);
    $this->get("/v1/videos/key-signed/{$lesson->id}")->assertStatus(403);

    // Отчисленный студент ключ по прежней ссылке не получит.
    $outsiderLink = $keyUrl;
    \App\Models\Enrollment::query()->where('user_id', $student->id)->where('course_id', $course->id)->delete();
    $this->get($outsiderLink)->assertStatus(403);

    // Срок: через ключевой TTL ссылка недействительна.
    enrollUser($student, $course);
    $this->get($keyUrl)->assertOk();
    $this->travel((int) config('skillup.video_key_ttl') + 5)->seconds();
    $this->get($keyUrl)->assertStatus(403);
});

it('видео-поля в уроке и каталоге: студент не видит исходник при HLS, внутренний ключ и заметку; владелец видит всё; ссылки подписаны', function () {
    [$teacher, $course, $lesson, $student] = videoSetup();
    $lesson->forceFill([
        'video_status' => 'READY', 'video_s3_key' => "videos/{$lesson->id}/s.mp4", 'video_url' => "/storage/videos/{$lesson->id}/s.mp4",
        'hls_playlist_url' => "/storage/videos/{$lesson->id}/hls-abcd1234/index.m3u8", 'subtitles_vtt_url' => "/storage/videos/{$lesson->id}/subtitles.vtt", 'video_error' => 'Ошибка ffmpeg: путь',
    ])->save();

    $s = $this->getJson("/v1/lessons/{$lesson->id}", bearer($student))->assertOk();
    expect($s->json('videoUrl'))->toBeNull()->and($s->json('videoS3Key'))->toBeNull()->and($s->json('videoError'))->toBeNull()
        ->and($s->json('hlsPlaylistUrl'))->toBe("/v1/videos/{$lesson->id}/playlist.m3u8")
        ->and($s->json('subtitlesVttUrl'))->toContain('signature=');
    $t = $this->getJson("/v1/lessons/{$lesson->id}", bearer($teacher))->assertOk();
    expect($t->json('videoUrl'))->toContain('signature=')->and($t->json('videoS3Key'))->toBe("videos/{$lesson->id}/s.mp4")->and($t->json('videoError'))->toBe('Ошибка ffmpeg: путь');

    $c = $this->getJson("/v1/courses/{$course->id}", bearer($student))->assertOk();
    expect($c->json('modules.0.lessons.0.videoUrl'))->toBeNull()->and($c->json('modules.0.lessons.0.videoS3Key'))->toBeNull();
    $mine = $this->getJson('/v1/me/enrollments', bearer($student))->assertOk();
    expect($mine->json('0.course.modules.0.lessons.0.videoS3Key'))->toBeNull();

    // без HLS студент получает подписанную ссылку на исходник
    $lesson->forceFill(['hls_playlist_url' => null])->save();
    $s2 = $this->getJson("/v1/lessons/{$lesson->id}", bearer($student))->assertOk();
    expect($s2->json('videoUrl'))->toContain('signature=');
});

it('статус видео: записанный и владелец; посторонний 403; нет урока 404; поля Node сохранены', function () {
    [$teacher, , $lesson, $student, $outsider] = videoSetup();
    $res = $this->getJson("/v1/lessons/{$lesson->id}/video", bearer($teacher))->assertOk();
    expect($res->json())->toBe(['id' => $lesson->id, 'videoStatus' => 'NONE', 'videoUrl' => null, 'hlsPlaylistUrl' => null, 'subtitlesVttUrl' => null, 'videoError' => null, 'videoS3Key' => null]);
    $this->getJson("/v1/lessons/{$lesson->id}/video", bearer($student))->assertOk();
    $this->getJson("/v1/lessons/{$lesson->id}/video", bearer($outsider))->assertStatus(403);
    $this->getJson('/v1/lessons/01900000-0000-7000-8000-000000000000/video', bearer($teacher))->assertStatus(404);
});

it('без ffmpeg видео остаётся в исходном формате без HLS и ключа, студент получает подписанную ссылку', function () {
    config(['skillup.media.ffmpeg' => 'skillup-no-such-ffmpeg']);
    [$teacher, , $lesson, $student] = videoSetup();

    postVideo($teacher, $lesson->id, videoFile('a.mp4', 'не важно'))->assertStatus(202);

    $row = Lesson::query()->find($lesson->id);
    expect($row->video_status)->toBe('READY')->and($row->hls_playlist_url)->toBeNull()->and($row->video_error)->toBe('ffmpeg не установлен — видео доступно в исходном формате без HLS и DRM.')
        ->and(VideoKey::query()->where('lesson_id', $lesson->id)->count())->toBe(0);
    $url = $this->getJson("/v1/lessons/{$lesson->id}/video", bearer($student))->json('videoUrl');
    expect($url)->toContain('signature=');
    $this->get($url)->assertOk();
    $this->getJson("/v1/videos/key/{$lesson->id}", bearer($student))->assertStatus(404);
});

it('повторная загрузка заменяет предыдущую: один ключ, старый HLS удалён, ручные субтитры остаются', function () {
    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , $lesson] = videoSetup();
    postVideo($teacher, $lesson->id, videoFile())->assertStatus(202);
    postVtt($teacher, $lesson->id, "WEBVTT\n\n00:00.000 --> 00:01.000\nпривет\n")->assertOk();
    $first = Lesson::query()->find($lesson->id);
    $firstKey = VideoKey::query()->where('lesson_id', $lesson->id)->first()->key_hex;

    postVideo($teacher, $lesson->id, videoFile('second.mp4'))->assertStatus(202);

    $second = Lesson::query()->find($lesson->id);
    expect($second->hls_playlist_url)->not->toBe($first->hls_playlist_url)->and($second->video_s3_key)->not->toBe($first->video_s3_key)
        ->and(VideoKey::query()->where('lesson_id', $lesson->id)->count())->toBe(1)
        ->and(VideoKey::query()->where('lesson_id', $lesson->id)->first()->key_hex)->not->toBe($firstKey)
        ->and(FileStorage::disk()->exists(FileStorage::keyFromUrl($first->hls_playlist_url)))->toBeFalse()
        ->and(FileStorage::disk()->exists(FileStorage::keyFromUrl($first->video_url)))->toBeFalse()
        ->and(FileStorage::disk()->exists("videos/{$lesson->id}/subtitles.vtt"))->toBeTrue()
        ->and($second->subtitles_vtt_url)->toBe($first->subtitles_vtt_url);
    $hlsDirs = collect(FileStorage::disk()->directories("videos/{$lesson->id}"));
    expect($hlsDirs)->toHaveCount(1);
});

it('результат обработки не записывается, если загрузку заменили или удалили; чужие файлы не трогаются', function () {
    [$teacher, , $lesson] = videoSetup();
    $lesson->forceFill(['video_status' => 'PROCESSING', 'video_s3_key' => "videos/{$lesson->id}/new.mp4"])->save();
    $result = ['mode' => 'hls', 'videoUrl' => '/storage/x', 'hlsPlaylistUrl' => '/storage/y', 'keyHex' => str_repeat('a', 32), 'note' => 'n', 'hlsDir' => null];
    $pipeline = app(VideoPipeline::class);

    expect($pipeline->finish($lesson->id, "videos/{$lesson->id}/old.mp4", $result))->toBeFalse()
        ->and(Lesson::query()->find($lesson->id)->video_status)->toBe('PROCESSING')->and(VideoKey::query()->count())->toBe(0);

    $pipeline->fail($lesson->id, "videos/{$lesson->id}/old.mp4", 'ошибка старой загрузки');
    expect(Lesson::query()->find($lesson->id)->video_status)->toBe('PROCESSING');
    $pipeline->fail($lesson->id, "videos/{$lesson->id}/new.mp4", 'ошибка текущей');
    expect(Lesson::query()->find($lesson->id))->video_status->toBe('FAILED')->video_error->toBe('ошибка текущей');
});

it('удаление: владелец и админ; состояние сброшено, файлы и ключ удалены; студент 403; нет урока 404; другой урок не затронут', function () {
    [$teacher, $course, $lesson, $student] = videoSetup();
    $sibling = $course->modules()->first()->lessons()->create(['title' => 'Соседний', 'content' => 'x', 'order_num' => 2]);
    FileStorage::disk()->put("videos/{$sibling->id}/keep.mp4", 'x');
    FileStorage::disk()->put("videos/{$lesson->id}/s.mp4", 'x');
    FileStorage::disk()->put("videos/{$lesson->id}/hls-aaaa1111/index.m3u8", 'x');
    $lesson->forceFill(['video_status' => 'READY', 'video_s3_key' => "videos/{$lesson->id}/s.mp4", 'video_url' => '/storage/a', 'hls_playlist_url' => '/storage/b', 'subtitles_vtt_url' => '/storage/c', 'video_error' => 'n'])->save();
    (new VideoKey)->forceFill(['lesson_id' => $lesson->id, 'key_hex' => str_repeat('b', 32)])->save();
    $url = "/v1/lessons/{$lesson->id}/video";

    $this->deleteJson($url, [], bearer($student))->assertStatus(403);
    $this->deleteJson($url, [], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->deleteJson('/v1/lessons/01900000-0000-7000-8000-000000000000/video', [], bearer($teacher))->assertStatus(404);
    $this->deleteJson($url, [], bearer($teacher))->assertOk()->assertExactJson(['ok' => true]);

    expect(Lesson::query()->find($lesson->id)->only(['video_status', 'video_s3_key', 'video_url', 'hls_playlist_url', 'subtitles_vtt_url', 'video_error']))
        ->toBe(['video_status' => 'NONE', 'video_s3_key' => null, 'video_url' => null, 'hls_playlist_url' => null, 'subtitles_vtt_url' => null, 'video_error' => null])
        ->and(VideoKey::query()->count())->toBe(0)
        ->and(FileStorage::disk()->allFiles("videos/{$lesson->id}"))->toBe([])
        ->and(FileStorage::disk()->exists("videos/{$sibling->id}/keep.mp4"))->toBeTrue();
    $this->deleteJson($url, [], bearer(User::factory()->admin()->create()))->assertOk();
});

it('ревью: удаление каталогов ограничено видом videos/<uuid>: «..», короткие и чужие префиксы отклоняются', function () {
    FileStorage::disk()->put('materials/keep.txt', 'x');
    foreach (['videos', 'videos/', 'videos/..', 'videos/a', 'materials', '', 'videos/01900000-0000-7000-8000-000000000000/..', 'videos/../materials'] as $prefix) {
        expect(fn () => FileStorage::purge($prefix))->toThrow(InvalidArgumentException::class);
    }
    expect(FileStorage::disk()->exists('materials/keep.txt'))->toBeTrue();
});

it('субтитры вручную: WebVTT (в том числе с BOM) принимается, подписанная ссылка отдаётся как text/vtt; не VTT, не UTF-8, студент, нет файла — отказ', function () {
    [$teacher, , $lesson, $student] = videoSetup();

    $ok = postVtt($teacher, $lesson->id, "\xEF\xBB\xBFWEBVTT\n\n00:00.000 --> 00:01.000\nПривет\n")->assertOk();
    expect($ok->json('id'))->toBe($lesson->id)->and($ok->json('subtitlesVttUrl'))->toContain('signature=')->and($ok->json())->toHaveKeys(['title', 'videoStatus', 'orderNum']);
    $res = $this->get($ok->json('subtitlesVttUrl'))->assertOk();
    expect($res->headers->get('Content-Type'))->toStartWith('text/vtt');
    expect(Lesson::query()->find($lesson->id)->subtitles_vtt_url)->toBe("/storage/videos/{$lesson->id}/subtitles.vtt");

    postVtt($teacher, $lesson->id, "1\n00:00 --> 00:01\nне vtt")->assertStatus(400);
    postVtt($teacher, $lesson->id, "WEBVTTX\n")->assertStatus(400);
    postVtt($teacher, $lesson->id, "WEBVTT\n\n\xFF\xFE")->assertStatus(400);
    postVtt($student, $lesson->id, "WEBVTT\n")->assertStatus(403);
    $this->post("/v1/lessons/{$lesson->id}/video/subtitles", [], bearer($teacher) + ['Accept' => 'application/json'])->assertStatus(400)->assertJson(['error' => 'VTT-файл не загружен']);
    postVtt($teacher, '01900000-0000-7000-8000-000000000000', "WEBVTT\n")->assertStatus(404);
});

it('автосубтитры: без видео 400, без whisper ok=false, с whisper запускается задача и субтитры появляются в уроке; студент 403', function () {
    [$teacher, , $lesson, $student] = videoSetup();
    $url = "/v1/lessons/{$lesson->id}/video/subtitles/generate";

    $this->postJson($url, [], bearer($student))->assertStatus(403);
    $this->postJson($url, [], bearer($teacher))->assertStatus(400)->assertJson(['error' => 'Сначала загрузите видео']);

    if (! ffmpegPresent()) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    postVideo($teacher, $lesson->id, videoFile())->assertStatus(202);
    config(['skillup.media.whisper' => 'skillup-no-such-whisper']);
    $this->postJson($url, [], bearer($teacher))->assertOk()->assertJson(['ok' => false])->assertSee('Whisper не установлен');

    // Поддельный whisper: принимает те же аргументы и пишет VTT в --output_dir.
    $fake = sys_get_temp_dir().DIRECTORY_SEPARATOR.'fake-whisper-'.getmypid().'.php';
    file_put_contents($fake, '<?php if (in_array("--help", $argv)) exit(0); $i = array_search("--output_dir", $argv); file_put_contents($argv[$i + 1]."/audio.vtt", "WEBVTT\n\n00:00.000 --> 00:01.000\nтест\n");');
    config(['skillup.media.whisper' => [PHP_BINARY, $fake]]);

    $res = $this->postJson($url, [], bearer($teacher))->assertOk();
    expect($res->json('ok'))->toBeTrue();
    $row = Lesson::query()->find($lesson->id);
    expect($row->subtitles_vtt_url)->toBe("/storage/videos/{$lesson->id}/subtitles.vtt")->and(FileStorage::disk()->get("videos/{$lesson->id}/subtitles.vtt"))->toContain('WEBVTT');
    unlink($fake);
});

it('возможности обработки: драйвер, ffmpeg, whisper, nonce; любой вошедший; без токена 401', function () {
    [, , , $student] = videoSetup();
    $res = $this->getJson('/v1/media/capabilities', bearer($student))->assertOk();
    expect($res->json())->toHaveKeys(['driver', 'ffmpeg', 'whisper', 'nonce'])->and($res->json('driver'))->toBe('local')
        ->and($res->json('nonce'))->toMatch('/^[0-9a-f]{8}$/')->and($res->json('ffmpeg'))->toBeBool();
    $this->getJson('/v1/media/capabilities')->assertStatus(401);
});

it('сбой задачи: урок не остаётся в PROCESSING', function () {
    [$teacher, , $lesson] = videoSetup();
    $lesson->forceFill(['video_status' => 'PROCESSING', 'video_s3_key' => "videos/{$lesson->id}/s.mp4"])->save();

    (new ProcessVideo($lesson->id, "videos/{$lesson->id}/s.mp4"))->failed(new RuntimeException('timeout'));

    expect(Lesson::query()->find($lesson->id))->video_status->toBe('FAILED')->video_error->toContain('прервана');
});

it('ревью: автосубтитры только для готового видео — при FAILED и PROCESSING 409, непроверенный файл в ffmpeg не попадает', function () {
    [$teacher, , $lesson] = videoSetup();
    config(['skillup.media.whisper' => [PHP_BINARY, '-r', 'exit(0);']]);
    foreach (['FAILED', 'PROCESSING'] as $status) {
        $lesson->forceFill(['video_status' => $status, 'video_s3_key' => "videos/{$lesson->id}/s.mp4"])->save();
        FileStorage::disk()->put("videos/{$lesson->id}/s.mp4", "#EXTM3U\n");
        $this->postJson("/v1/lessons/{$lesson->id}/video/subtitles/generate", [], bearer($teacher))->assertStatus(409);
    }
});

it('ревью: повторная загрузка не перечисляет каталог — файл параллельной загрузки, ещё не записанный в базу, не удаляется', function () {
    config(['skillup.media.ffmpeg' => 'skillup-no-such-ffmpeg']);
    [$teacher, , $lesson] = videoSetup();
    FileStorage::disk()->put("videos/{$lesson->id}/parallel-upload.mp4", 'x');

    postVideo($teacher, $lesson->id, videoFile('a.mp4', 'содержимое'))->assertStatus(202);

    expect(FileStorage::disk()->exists("videos/{$lesson->id}/parallel-upload.mp4"))->toBeTrue();
});

it('ревью: очередь не перезапускает долгие задания, остатки рабочих каталогов старше суток чистятся', function () {
    expect(config('queue.connections.database.retry_after'))->toBeGreaterThan(4 * 3600 + 3700);
    $old = storage_path('app/tmp/video-testold');
    $new = storage_path('app/tmp/subs-testnew');
    @mkdir($old, 0777, true);
    @mkdir($new, 0777, true);
    touch($old, time() - 2 * 86400);

    expect(VideoPipeline::cleanStaleTemp())->toBeGreaterThanOrEqual(1)->and(is_dir($old))->toBeFalse()->and(is_dir($new))->toBeTrue();
    rmdir($new);
});

it('ревью: тело больше post_max_size даёт 413 «Файл слишком большой», а не «Файл видео не загружен»', function () {
    [$teacher, , $lesson] = videoSetup();
    $over = (string) (self_limit() + 1);

    $res = $this->call('POST', "/v1/lessons/{$lesson->id}/video", [], [], [], ['CONTENT_LENGTH' => $over, 'HTTP_AUTHORIZATION' => bearer($teacher)['Authorization'], 'HTTP_ACCEPT' => 'application/json', 'CONTENT_TYPE' => 'multipart/form-data; boundary=x']);

    expect($res->getStatusCode())->toBe(413);
});

function self_limit(): int
{
    $v = (string) ini_get('post_max_size');
    $n = (int) $v;

    switch (strtolower(substr(trim($v), -1))) {
        case 'g':
            return $n * 1024 ** 3;
        case 'm':
            return $n * 1024 ** 2;
        case 'k':
            return $n * 1024;
        default:
            return $n;
    }
}

it('защита видео: URI во всех тегах плейлиста подписывается, выход за каталог и чужие адреса обнуляются', function () {
    [$teacher, , $lesson, $student] = videoSetup();
    $dir = "videos/{$lesson->id}/hls-abcd1234";
    FileStorage::disk()->put("{$dir}/index.m3u8", "#EXTM3U\n#EXT-X-MAP:URI=\"init.mp4\"\n#EXT-X-KEY:METHOD=AES-128,URI=\"http://localhost:5000/v1/videos/key/x\",IV=0xAB\n#EXTINF:4,\nsegment_000.m4s\n#EXTINF:4,\n../../other/secret.ts\n#EXTINF:4,\nhttp://evil.example/x.ts\n");
    $lesson->forceFill(['video_status' => 'READY', 'hls_playlist_url' => "/storage/{$dir}/index.m3u8"])->save();

    $body = $this->get("/v1/videos/{$lesson->id}/playlist.m3u8", bearer($student))->assertOk()->getContent();

    expect($body)->toMatch('#EXT-X-MAP:URI="/storage/videos/'.$lesson->id.'/hls-abcd1234/init\.mp4\?expires=\d+&signature=[0-9a-f]+"#')
        ->toMatch('#\n/storage/videos/'.$lesson->id.'/hls-abcd1234/segment_000\.m4s\?expires=#')
        ->toContain('/v1/videos/key-signed/'.$lesson->id)->not->toContain('localhost:5000')->not->toContain('secret.ts')->not->toContain('evil.example');
});

it('защита видео: плейлист и подписанный ключ ограничены по частоте', function () {
    config(['skillup.rate_limits.video_playlist' => 2]);
    [, , $lesson, $student] = videoSetup();
    $dir = "videos/{$lesson->id}/hls-abcd1234";
    FileStorage::disk()->put("{$dir}/index.m3u8", "#EXTM3U\n#EXTINF:4,\nsegment_000.ts\n");
    $lesson->forceFill(['video_status' => 'READY', 'hls_playlist_url' => "/storage/{$dir}/index.m3u8"])->save();

    $codes = [];
    for ($i = 0; $i < 4; $i++) {
        $codes[] = $this->get("/v1/videos/{$lesson->id}/playlist.m3u8", bearer($student))->getStatusCode();
    }

    expect($codes)->toBe([200, 200, 429, 429]);
});
