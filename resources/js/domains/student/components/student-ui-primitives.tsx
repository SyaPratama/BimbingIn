import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Clock,
    RefreshCw,
    X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatusPillTone =
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'neutral';

const TONE_STYLES: Record<StatusPillTone, string> = {
    info: 'bg-navy-100 text-navy-800',
    success: 'bg-[#E6F4EC] text-[#146C43]',
    warning: 'bg-[#FFF3D6] text-[#7A4B00]',
    danger: 'bg-[#FDECEC] text-[#A3231B]',
    neutral: 'bg-[#F0F4FA] text-[#46566B]',
};

export const StudentStatusPill = ({
    tone = 'info',
    icon,
    children,
    className,
}: {
    tone?: StatusPillTone;
    icon?: 'clock' | 'check' | 'refresh' | 'alert' | 'x' | 'none';
    children: ReactNode;
    className?: string;
}) => {
    const iconEl = (() => {
        switch (icon) {
            case 'clock':
                return <Clock aria-hidden="true" className="size-3 shrink-0" />;
            case 'check':
                return <Check aria-hidden="true" className="size-3 shrink-0" />;
            case 'refresh':
                return (
                    <RefreshCw aria-hidden="true" className="size-3 shrink-0" />
                );
            case 'alert':
                return (
                    <AlertCircle
                        aria-hidden="true"
                        className="size-3 shrink-0"
                    />
                );
            case 'x':
                return <X aria-hidden="true" className="size-3 shrink-0" />;
            default:
                return null;
        }
    })();

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-4 font-semibold tracking-[0.002em]',
                TONE_STYLES[tone],
                className,
            )}
        >
            {iconEl}
            {children}
        </span>
    );
};

export type ConfirmationSummaryRow = {
    icon: ReactNode;
    label: string;
    value: string;
};

export const StudentConfirmationView = ({
    tone = 'success',
    icon,
    title,
    description,
    rows = [],
    primaryAction,
    secondaryAction,
    extra,
}: {
    tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
    icon?: ReactNode;
    title: string;
    description: string;
    rows?: ConfirmationSummaryRow[];
    primaryAction:
        | { label: string; href: string }
        | { label: string; onClick: () => void; disabled?: boolean };
    secondaryAction?:
        | { label: string; href: string }
        | { label: string; onClick: () => void };
    extra?: ReactNode;
}) => {
    const badgeBg =
        tone === 'success'
            ? 'bg-[#E6F4EC] text-[#146C43]'
            : tone === 'warning'
              ? 'bg-[#FFF3D6] text-[#7A4B00]'
              : tone === 'danger'
                ? 'bg-[#FDECEC] text-[#A3231B]'
                : 'bg-navy-050 text-navy-800';

    return (
        <main className="flex flex-1 flex-col gap-5 px-4 pt-6 pb-8">
            <div className="flex flex-col items-center gap-3 text-center">
                <span
                    className={cn(
                        'flex size-[72px] items-center justify-center rounded-full',
                        badgeBg,
                    )}
                >
                    {icon ?? (
                        <CheckCircle2
                            aria-hidden="true"
                            className="size-8 stroke-[2]"
                        />
                    )}
                </span>
                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                    {title}
                </h2>
                <p className="max-w-[330px] text-sm leading-5 font-medium text-[#5A6A80]">
                    {description}
                </p>
            </div>

            {rows.length > 0 ? (
                <section className="flex flex-col gap-3.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                    {rows.map((row) => (
                        <div key={row.label} className="flex items-start gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                {row.icon}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    {row.label}
                                </span>
                                <span className="text-sm leading-5 font-semibold break-words text-[#101B2D]">
                                    {row.value}
                                </span>
                            </div>
                        </div>
                    ))}
                </section>
            ) : null}

            {extra}

            <div className="flex flex-col gap-3 pt-1">
                {'href' in primaryAction ? (
                    <Link
                        href={primaryAction.href}
                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                    >
                        {primaryAction.label}
                    </Link>
                ) : (
                    <button
                        type="button"
                        disabled={primaryAction.disabled}
                        onClick={primaryAction.onClick}
                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {primaryAction.label}
                    </button>
                )}

                {secondaryAction ? (
                    'href' in secondaryAction ? (
                        <Link
                            href={secondaryAction.href}
                            className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            {secondaryAction.label}
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={secondaryAction.onClick}
                            className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            {secondaryAction.label}
                        </button>
                    )
                ) : null}
            </div>
        </main>
    );
};

export const StudentBulletChecklist = ({
    title,
    items,
}: {
    title: string;
    items: Array<{ title: string; description: string }>;
}) => (
    <section className="flex flex-col gap-3 rounded-2xl bg-[#EEF3F9] p-4">
        <h3 className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900">
            {title}
        </h3>
        <ul className="flex flex-col gap-3">
            {items.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                    <span
                        aria-hidden="true"
                        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-gold-100"
                    >
                        <span className="size-1.5 rounded-full bg-navy-900" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                            {item.title}
                        </p>
                        <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                            {item.description}
                        </p>
                    </div>
                </li>
            ))}
        </ul>
    </section>
);

export type TimelineStep = {
    title: string;
    subtitle: string;
    state: 'done' | 'pending' | 'rejected';
};

export const StudentStatusTimeline = ({
    heading = 'Riwayat status',
    steps,
}: {
    heading?: string;
    steps: TimelineStep[];
}) => (
    <section className="flex flex-col gap-3">
        <h3 className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]">
            {heading}
        </h3>
        <ol className="flex flex-col gap-3.5">
            {steps.map((step) => (
                <li key={step.title} className="flex items-start gap-3">
                    {step.state === 'done' ? (
                        <span
                            aria-hidden="true"
                            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-navy-800 text-white"
                        >
                            <Check className="size-3.5 stroke-[2.5]" />
                        </span>
                    ) : step.state === 'rejected' ? (
                        <span
                            aria-hidden="true"
                            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#A3231B] text-white"
                        >
                            <X className="size-3.5 stroke-[2.5]" />
                        </span>
                    ) : (
                        <span
                            aria-hidden="true"
                            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-[#C3CEDD] bg-white"
                        />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p
                            className={cn(
                                'text-sm leading-5 font-semibold',
                                step.state === 'pending'
                                    ? 'text-[#5A6A80]'
                                    : 'text-[#101B2D]',
                            )}
                        >
                            {step.title}
                        </p>
                        <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                            {step.subtitle}
                        </p>
                    </div>
                </li>
            ))}
        </ol>
    </section>
);
