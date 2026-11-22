<?php

namespace Tests\Unit;

use App\Services\FileStorage;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class FileStorageSecurityTest extends TestCase
{
    /** @var array<int, string> */
    private array $tempFiles = [];

    protected function tearDown(): void
    {
        foreach ($this->tempFiles as $path) {
            if (is_file($path)) {
                @unlink($path);
            }
        }
        $this->tempFiles = [];
        parent::tearDown();
    }

    public function test_rejects_disguised_php_and_script_tags_in_content(): void
    {
        $payloads = [
            ['evil.pdf', 'application/pdf', "<?php echo 'pwn'; ?>"],
            ['notes.txt', 'text/plain', "<?PHP echo 'upper'; ?>"],
            ['photo.png', 'image/png', "\x89PNG\r\n\x1a\n<?= \$_POST['x'] ?>"],
            ['doc.pdf', 'application/pdf', "%PDF-1.4\n<? echo 1; ?>"],
            ['tabs.txt', 'text/plain', "hello\n<?\techo 1; ?>"],
        ];

        foreach ($payloads as [$name, $mime, $bytes]) {
            $file = $this->makeUploadedFile($name, $mime, $bytes);
            $this->assertSame(
                'Этот тип файла загружать нельзя',
                FileStorage::rejection($file, 1024 * 1024),
                "Expected rejection for disguised PHP payload in {$name}"
            );
        }
    }

    public function test_rejects_binary_executables_shebangs_and_phar_stubs(): void
    {
        $payloads = [
            ['firmware.bin.txt', 'text/plain', "\x7FELF\x02\x01\x01\x00"],
            ['invoice.pdf', 'application/pdf', "MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xFF\xFF"],
            ['readme.txt', 'text/plain', "#!/bin/bash\nrm -rf /\n"],
            ['helper.md', 'text/markdown', "#!/usr/bin/env python3\nprint(1)\n"],
            ['archive.png', 'image/png', "\x89PNG\r\n\x1a\n<?php __HALT_COMPILER(); ?>"],
            ['polyglot.txt', 'text/plain', "stub __halt_compiler(); data"],
        ];

        foreach ($payloads as [$name, $mime, $bytes]) {
            $file = $this->makeUploadedFile($name, $mime, $bytes);
            $this->assertSame(
                'Этот тип файла загружать нельзя',
                FileStorage::rejection($file, 1024 * 1024),
                "Expected rejection for dangerous signature in {$name}"
            );
        }
    }

    public function test_rejects_dangerous_server_filenames_and_double_extensions(): void
    {
        $names = [
            '.htaccess',
            '.HTACCESS',
            '.htpasswd',
            '.user.ini',
            'php.ini',
            'web.config',
            'WEB.CONFIG',
            'subdir/.htaccess',
            'exploit.php.pdf',
            'avatar.phtml',
            'tool.phar',
            'script.php7',
            'run.sh',
            'script.bash',
            'payload.bat',
            'dropper.cmd',
            'app.exe',
            'lib.dll',
            'setup.msi',
        ];

        foreach ($names as $name) {
            $file = $this->makeUploadedFile($name, 'text/plain', 'harmless text content');
            $this->assertSame(
                'Этот тип файла загружать нельзя',
                FileStorage::rejection($file, 1024 * 1024),
                "Expected rejection for dangerous filename {$name}"
            );
        }
    }

    public function test_allows_legitimate_pdfs_images_archives_and_text_homework(): void
    {
        $validFiles = [
            ['lecture.pdf', 'application/pdf', "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n"],
            ['diagram.png', 'image/png', "\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"],
            ['photo.jpg', 'image/jpeg', "\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01"],
            ['homework.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', "PK\x03\x04\x14\x00\x06\x00"],
            ['solution.zip', 'application/zip', "PK\x03\x04\x14\x00\x00\x00"],
            ['icon.svg', 'image/svg+xml', '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg"></svg>'],
            ['notes.txt', 'text/plain', "Домашнее задание №1\nПривет, мир!\n"],
            ['initials.txt', 'text/plain', "MZ — это обычная текстовая заметка без бинарного заголовка.\n"],
            ['data.csv', 'text/csv', "id,name,score\n1,Алиса,100\n"],
        ];

        foreach ($validFiles as [$name, $mime, $bytes]) {
            $file = $this->makeUploadedFile($name, $mime, $bytes);
            $this->assertNull(
                FileStorage::rejection($file, 1024 * 1024),
                "Expected legitimate file {$name} to be accepted"
            );
        }
    }

    public function test_rejects_file_exceeding_max_bytes(): void
    {
        $file = $this->makeUploadedFile('big.txt', 'text/plain', str_repeat('A', 200));
        $this->assertSame('Файл слишком большой', FileStorage::rejection($file, 100));
    }

    private function makeUploadedFile(string $name, string $mime, string $content): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'skillup_fs_');
        file_put_contents($path, $content);
        $this->tempFiles[] = $path;

        return new UploadedFile($path, $name, $mime, null, true);
    }
}
