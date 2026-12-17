<?php

namespace App\Domain\Scheduling;

use DateTimeImmutable;
use DateTimeInterface;
use DateTimeZone;
use InvalidArgumentException;

final readonly class AvailabilityWindow
{
    public ?DateTimeZone $timezone;

    public int $startSeconds;

    public int $endSeconds;

    public function __construct(
        public int $dayOfWeek,
        public string $startTime,
        public string $endTime,
        DateTimeZone|string|null $timezone = null,
    ) {
        if ($this->dayOfWeek < 1 || $this->dayOfWeek > 7) {
            throw new InvalidArgumentException('Availability day of week must be between 1 and 7.');
        }

        $this->startSeconds = self::parseTime($this->startTime);
        $this->endSeconds = self::parseTime($this->endTime);

        if ($this->endSeconds <= $this->startSeconds) {
            throw new InvalidArgumentException('Availability end time must be after its start time.');
        }

        $this->timezone = $timezone instanceof DateTimeZone
            ? $timezone
            : ($timezone === null ? null : new DateTimeZone($timezone));
    }

    public function matches(DateTimeInterface $scheduledAt): bool
    {
        $local = $this->localize($scheduledAt);

        return (int) $local->format('N') === $this->dayOfWeek
            && $this->secondsSinceMidnight($local) >= $this->startSeconds
            && $this->secondsSinceMidnight($local) < $this->endSeconds;
    }

    public function containsInterval(TimeInterval $interval): bool
    {
        $start = $this->localize($interval->start);
        $end = $this->localize($interval->end);

        if ($start->format('Y-m-d') !== $end->format('Y-m-d')) {
            return false;
        }

        return $this->matches($interval->start)
            && (int) $end->format('N') === $this->dayOfWeek
            && $this->secondsSinceMidnight($end) <= $this->endSeconds;
    }

    public function timezoneOr(DateTimeInterface $dateTime): DateTimeZone
    {
        return $this->timezone ?? $dateTime->getTimezone();
    }

    private function localize(DateTimeInterface $dateTime): DateTimeImmutable
    {
        return DateTimeImmutable::createFromInterface($dateTime)->setTimezone($this->timezoneOr($dateTime));
    }

    private function secondsSinceMidnight(DateTimeInterface $dateTime): int
    {
        return ((int) $dateTime->format('H') * 3600)
            + ((int) $dateTime->format('i') * 60)
            + (int) $dateTime->format('s');
    }

    private static function parseTime(string $time): int
    {
        if (! preg_match('/^(?<hour>\d{2}):(?<minute>\d{2})(?::(?<second>\d{2}))?$/', $time, $matches)) {
            throw new InvalidArgumentException('Availability times must use HH:MM or HH:MM:SS format.');
        }

        $hour = (int) $matches['hour'];
        $minute = (int) $matches['minute'];
        $second = isset($matches['second']) ? (int) $matches['second'] : 0;

        if ($hour > 23 || $minute > 59 || $second > 59) {
            throw new InvalidArgumentException('Availability time contains an invalid clock value.');
        }

        return ($hour * 3600) + ($minute * 60) + $second;
    }
}
