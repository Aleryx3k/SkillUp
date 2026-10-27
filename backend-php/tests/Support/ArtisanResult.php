<?php

namespace Tests\Support;

use PHPUnit\Framework\Assert;

/**
 * Результат консольной команды в тестах. В Laravel 8 у PendingCommand нет expectsOutputToContain и doesntExpectOutputToContain
 * (они появились в Laravel 9), а команды проекта проверяются именно по фрагментам вывода и коду завершения.
 */
final class ArtisanResult
{
    /** @var int */
    private $code;

    /** @var string */
    private $output;

    public function __construct(int $code, string $output)
    {
        $this->code = $code;
        $this->output = $output;
    }

    public function expectsOutputToContain(string $needle): self
    {
        Assert::assertStringContainsString($needle, $this->output, "Вывод команды не содержит «{$needle}». Вывод:\n".$this->output);

        return $this;
    }

    public function doesntExpectOutputToContain(string $needle): self
    {
        Assert::assertStringNotContainsString($needle, $this->output, "Вывод команды не должен содержать «{$needle}». Вывод:\n".$this->output);

        return $this;
    }

    public function assertExitCode(int $code): self
    {
        Assert::assertSame($code, $this->code, "Код завершения команды {$this->code}, ожидался {$code}. Вывод:\n".$this->output);

        return $this;
    }

    public function run(): int
    {
        return $this->code;
    }

    public function output(): string
    {
        return $this->output;
    }
}
