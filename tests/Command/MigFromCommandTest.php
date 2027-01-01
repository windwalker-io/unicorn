<?php

declare(strict_types=1);

namespace Unicorn\Test\Command;

use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use ReflectionClass;
use ReflectionMethod;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\ArrayInput;
use Symfony\Component\Console\Output\BufferedOutput;
use Unicorn\Command\MigFromCommand;
use Unicorn\Migration\MigrationSourceAnalysis;
use Windwalker\Console\IO;
use Windwalker\Filesystem\Filesystem;

class MigFromCommandTest extends TestCase
{
    private string $directory;

    protected function setUp(): void
    {
        $this->directory = dirname(__DIR__, 5) . '/tmp/unicorn-mig-from-' . uniqid('', true);
        Filesystem::get($this->directory)->mkdir();
    }

    protected function tearDown(): void
    {
        Filesystem::get($this->directory)->deleteIfExists();
    }

    #[Test]
    public function directoryAggregatesFilesAndLaterTableDefinitionsReplaceEarlierOnes(): void
    {
        Filesystem::get($this->directory . '/01-first.yml')->write(
            <<<YAML
            articles:
              columns:
                id:
                old_column: int
            YAML
        );
        Filesystem::get($this->directory . '/02-later.yml')->write(
            <<<YAML
            articles:
              columns:
                id: int
                title: varchar
            categories:
              columns:
                id: int
            YAML
        );
        Filesystem::get($this->directory . '/ignored.txt')->write('not a migration file');

        $analysis = $this->analyzeSources($this->directory);

        self::assertSame(['articles'], array_keys($analysis->migrationGroups['article']));
        self::assertSame(['categories'], array_keys($analysis->migrationGroups['category']));
        self::assertSame(['id', 'title'], array_map(
            static fn($column) => $column->name,
            $analysis->migrationGroups['article']['articles']->columns
        ));
        self::assertSame([], $analysis->emptyTypes);
    }

    #[Test]
    public function directoryWithoutSupportedFilesThrows(): void
    {
        Filesystem::get($this->directory . '/ignored.txt')->write('not a migration file');

        try {
            $this->analyzeSources($this->directory);
            self::fail('Expected an exception for a directory without supported files.');
        } catch (\InvalidArgumentException $exception) {
            self::assertStringContainsString('contains no supported migration files', $exception->getMessage());
        }
    }

    #[Test]
    public function passcodeGateBlocksBeforeReadingSources(): void
    {
        $_SERVER['DB_MIGRATION_GATE'] = 'passcode';

        try {
            $output = new BufferedOutput();
            $io = new IO(new ArrayInput([]), $output, new Command('mig:from'));
            $command = new ReflectionClass(MigFromCommand::class)->newInstanceWithoutConstructor();

            self::assertSame(255, $command->execute($io));
            self::assertStringContainsString('not allowed', $output->fetch());
        } finally {
            unset($_SERVER['DB_MIGRATION_GATE']);
        }
    }

    /**
     * @throws  \ReflectionException
     */
    private function analyzeSources(string $path): MigrationSourceAnalysis
    {
        $command = new ReflectionClass(MigFromCommand::class)->newInstanceWithoutConstructor();

        return new ReflectionMethod(MigFromCommand::class, 'analyzeSources')->invoke($command, $path);
    }
}
