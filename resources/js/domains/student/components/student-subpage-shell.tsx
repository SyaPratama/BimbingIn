import { Link } from '@inertiajs/react';
import backIcon from '@/assets/student/documents/back.svg';

export const StudentSubpageFrame = ({
    children,
}: {
    children: React.ReactNode;
}) => (
    <div
        className="min-h-svh w-full bg-[#F5F7FA] font-sans text-[#101B2D]"
        style={{ paddingTop: 'max(0px, env(safe-area-inset-top))' }}
    >
        <div className="mx-auto flex min-h-svh w-full max-w-[430px] flex-col lg:max-w-2xl">
            {children}
        </div>
    </div>
);

export const StudentAppBar = ({
    title,
    backHref,
}: {
    title: string;
    backHref: string;
}) => (
    <header className="flex shrink-0 items-center gap-2 px-2 py-2.5">
        <Link
            href={backHref}
            aria-label="Kembali"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
        >
            <img
                src={backIcon}
                alt=""
                className="size-[22px]"
                draggable={false}
            />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center font-display text-[17px] leading-6 font-semibold text-navy-900">
            {title}
        </h1>
        <span aria-hidden="true" className="size-11 shrink-0" />
    </header>
);
