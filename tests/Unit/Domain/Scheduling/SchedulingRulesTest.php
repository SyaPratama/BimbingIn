<?php

use App\Domain\Scheduling\AvailabilityWindow;
use App\Domain\Scheduling\DurationBounds;
use App\Domain\Scheduling\GuidanceSessionStateMachine;
use App\Domain\Scheduling\QuotaCalculator;
use App\Domain\Scheduling\ScheduleOverlapEvaluator;
use App\Domain\Scheduling\SchedulingErrorCode;
use App\Domain\Scheduling\SchedulingRuleService;
use App\Domain\Scheduling\SessionTransitionData;
use App\Domain\Scheduling\StudentCancellationRule;
use App\Domain\Scheduling\TimeInterval;
use App\Enums\GuidanceSessionStatus;
use App\Enums\SupervisionStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use DateTimeImmutable;
use DateTimeZone;

it('rejects scheduling for completed and terminated supervisions with stable codes', function (SupervisionStatus $status): void {
    $rules = new SchedulingRuleService;

    expect($rules->isSupervisionActive($status))->toBeFalse()
        ->and(fn () => $rules->assertSupervisionActive($status))
        ->toThrow(SchedulingDomainException::class);

    try {
        $rules->assertSupervisionActive($status);
    } catch (SchedulingDomainException $exception) {
        expect($exception->getErrorCode())->toBe(SchedulingErrorCode::SupervisionInactive->value);
    }
})->with([
    SupervisionStatus::Completed,
    SupervisionStatus::Terminated,
]);

it('allows only explicit adjacent session transitions', function (): void {
    $machine = new GuidanceSessionStateMachine;

    expect($machine->canTransition(GuidanceSessionStatus::Pending, GuidanceSessionStatus::Approved))->toBeTrue()
        ->and($machine->canTransition(GuidanceSessionStatus::Approved, GuidanceSessionStatus::Completed))->toBeTrue()
        ->and($machine->canTransition(GuidanceSessionStatus::Pending, GuidanceSessionStatus::Completed))->toBeFalse()
        ->and($machine->canTransition(GuidanceSessionStatus::Completed, GuidanceSessionStatus::Approved))->toBeFalse();

    expect(fn () => $machine->assertTransition(GuidanceSessionStatus::Pending, GuidanceSessionStatus::Completed))
        ->toThrow(SchedulingDomainException::class);

    try {
        $machine->assertTransition(GuidanceSessionStatus::Pending, GuidanceSessionStatus::Completed);
    } catch (SchedulingDomainException $exception) {
        expect($exception->getErrorCode())->toBe(SchedulingErrorCode::InvalidStateTransition->value);
    }
});

it('requires reasons for rejected, rescheduled, and no-show decisions', function (GuidanceSessionStatus $target): void {
    $machine = new GuidanceSessionStateMachine;
    $context = $target === GuidanceSessionStatus::Rescheduled
        ? SessionTransitionData::forReschedule(
            new DateTimeImmutable('2026-12-21 12:00:00+07:00'),
            new DateTimeImmutable('2026-12-21 10:00:00+07:00'),
        )
        : null;

    expect(fn () => $machine->assertTransition(GuidanceSessionStatus::Pending, $target, $context))
        ->toThrow(SchedulingDomainException::class);

    try {
        $machine->assertTransition(GuidanceSessionStatus::Pending, $target, $context);
    } catch (SchedulingDomainException $exception) {
        expect($exception->getErrorCode())->toBe(SchedulingErrorCode::InvalidStateTransition->value);
    }
})->with([
    GuidanceSessionStatus::Rejected,
    GuidanceSessionStatus::Rescheduled,
    GuidanceSessionStatus::NoShow,
]);

it('requires a future datetime and reason when rescheduling', function (): void {
    $machine = new GuidanceSessionStateMachine;
    $now = new DateTimeImmutable('2026-12-21 10:00:00+07:00');

    expect(fn () => $machine->assertTransition(
        GuidanceSessionStatus::Pending,
        GuidanceSessionStatus::Rescheduled,
        SessionTransitionData::withReason('Please choose another time.'),
    ))->toThrow(SchedulingDomainException::class);

    expect(fn () => $machine->assertTransition(
        GuidanceSessionStatus::Pending,
        GuidanceSessionStatus::Rescheduled,
        SessionTransitionData::forReschedule($now, $now, 'Please choose another time.'),
    ))->toThrow(SchedulingDomainException::class);

    expect($machine->canTransition(
        GuidanceSessionStatus::Pending,
        GuidanceSessionStatus::Rescheduled,
        SessionTransitionData::forReschedule(
            new DateTimeImmutable('2026-12-21 12:00:00+07:00'),
            $now,
            'Please choose another time.',
        ),
    ))->toBeTrue();
});

it('enforces the exact two-hour student cancellation cutoff', function (): void {
    $rule = new StudentCancellationRule;
    $scheduledAt = new DateTimeImmutable('2026-12-21 10:00:00+07:00');
    $exactCutoff = new DateTimeImmutable('2026-12-21 08:00:00+07:00');
    $oneSecondLate = new DateTimeImmutable('2026-12-21 08:00:01+07:00');

    expect($rule->isAllowed($scheduledAt, $exactCutoff))->toBeTrue()
        ->and($rule->isAllowed($scheduledAt, $oneSecondLate))->toBeFalse();

    expect(fn () => $rule->assertAllowed($scheduledAt, $oneSecondLate))
        ->toThrow(SchedulingDomainException::class);

    try {
        $rule->assertAllowed($scheduledAt, $oneSecondLate);
    } catch (SchedulingDomainException $exception) {
        expect($exception->getErrorCode())->toBe(SchedulingErrorCode::SessionCancellationCutoff->value);
    }
});

it('allows pending cancellation and applies the cutoff only to approved sessions', function (): void {
    $rules = new SchedulingRuleService;
    $scheduledAt = new DateTimeImmutable('2026-12-21 10:00:00+07:00');
    $beforeCutoff = new DateTimeImmutable('2026-12-21 07:59:59+07:00');
    $insideCutoff = new DateTimeImmutable('2026-12-21 08:00:01+07:00');

    expect($rules->isStudentCancellationAllowed(GuidanceSessionStatus::Pending, $scheduledAt, $insideCutoff))->toBeTrue()
        ->and($rules->isStudentCancellationAllowed(GuidanceSessionStatus::Approved, $scheduledAt, $beforeCutoff))->toBeTrue()
        ->and($rules->isStudentCancellationAllowed(GuidanceSessionStatus::Approved, $scheduledAt, $insideCutoff))->toBeFalse();

    $rules->assertStudentCancellationAllowed(GuidanceSessionStatus::Pending, $scheduledAt, $insideCutoff);

    expect(fn () => $rules->assertStudentCancellationAllowed(
        GuidanceSessionStatus::Approved,
        $scheduledAt,
        $insideCutoff,
    ))->toThrow(SchedulingDomainException::class);
});

it('treats adjacent intervals as non-overlapping and one-minute intersections as overlapping', function (): void {
    $evaluator = new ScheduleOverlapEvaluator;
    $start = new DateTimeImmutable('2026-12-21 10:00:00+07:00');
    $boundary = new DateTimeImmutable('2026-12-21 10:30:00+07:00');
    $end = new DateTimeImmutable('2026-12-21 11:00:00+07:00');

    expect($evaluator->hasOverlap($start, $boundary, $boundary, $end))->toBeFalse()
        ->and($evaluator->hasOverlap(
            $start,
            $boundary,
            new DateTimeImmutable('2026-12-21 10:29:00+07:00'),
            $end,
        ))->toBeTrue()
        ->and($evaluator->overlaps(
            new TimeInterval($start, $end),
            new TimeInterval(
                new DateTimeImmutable('2026-12-21 10:15:00+07:00'),
                new DateTimeImmutable('2026-12-21 10:20:00+07:00'),
            ),
        ))->toBeTrue();
});

it('enforces the default duration bounds', function (): void {
    $bounds = new DurationBounds;

    expect($bounds->isValid(15))->toBeTrue()
        ->and($bounds->isValid(180))->toBeTrue()
        ->and($bounds->isValid(14))->toBeFalse()
        ->and($bounds->isValid(181))->toBeFalse();

    expect(fn () => $bounds->assertValid(14))
        ->toThrow(SchedulingDomainException::class);
});

it('matches availability by local day and time for timezone-aware datetimes', function (): void {
    $availability = new AvailabilityWindow(1, '09:00:00', '12:00:00', 'Asia/Jakarta');
    $mondayTenJakarta = new DateTimeImmutable('2026-12-21 03:00:00+00:00');
    $mondayNoonJakarta = new DateTimeImmutable('2026-12-21 05:00:00+00:00');
    $sundayAtJakarta = new DateTimeImmutable('2026-12-20 18:00:00+00:00');

    expect($availability->matches($mondayTenJakarta))->toBeTrue()
        ->and($availability->matches($mondayNoonJakarta))->toBeFalse()
        ->and($availability->matches($sundayAtJakarta))->toBeFalse();

    $rules = new SchedulingRuleService;
    expect($rules->matchesAvailability(
        $availability,
        $mondayTenJakarta,
        new DateTimeImmutable('2026-12-21 05:00:00+00:00'),
    ))->toBeTrue();
});

it('reports quota remaining and rejects a full quota', function (): void {
    $quota = new QuotaCalculator;

    expect($quota->remaining(3, 0))->toBe(3)
        ->and($quota->remaining(3, 2))->toBe(1)
        ->and($quota->remaining(3, 3))->toBe(0)
        ->and($quota->hasRemaining(3, 3))->toBeFalse();

    expect(fn () => $quota->assertAvailable(3, 3))
        ->toThrow(SchedulingDomainException::class);

    try {
        $quota->assertAvailable(3, 3);
    } catch (SchedulingDomainException $exception) {
        expect($exception->getErrorCode())->toBe(SchedulingErrorCode::SlotQuotaExceeded->value);
    }
});

it('uses absolute instants while preserving availability timezone semantics', function (): void {
    $rule = new StudentCancellationRule;
    $scheduledAt = new DateTimeImmutable('2026-12-21 03:00:00+00:00');
    $now = new DateTimeImmutable('2026-12-20 23:00:01-02:00');

    expect($rule->isAllowed($scheduledAt, $now))->toBeFalse();

    $jakarta = new DateTimeZone('Asia/Jakarta');
    expect((new AvailabilityWindow(1, '09:00', '12:00', $jakarta))->matches($scheduledAt))->toBeTrue();
});
