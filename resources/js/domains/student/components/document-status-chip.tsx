import chipRevisionIcon from '@/assets/student/documents/chip-revision.svg';
import chipVerifiedIcon from '@/assets/student/documents/chip-verified.svg';
import chipWaitingIcon from '@/assets/student/documents/chip-waiting.svg';
import type { DocumentReviewStatus } from '@/shared/constants/enums';
import {
    DOCUMENT_STATUS_CHIPS,
    type DocumentChipTone,
} from '../utils/student-document-view';

const CHIP_STYLES: Record<
    DocumentChipTone,
    { className: string; icon: string }
> = {
    waiting: { className: 'bg-navy-100 text-navy-600', icon: chipWaitingIcon },
    revision: {
        className: 'bg-[#fff3d6] text-warning',
        icon: chipRevisionIcon,
    },
    approved: {
        className: 'bg-[#e6f4ec] text-success',
        icon: chipVerifiedIcon,
    },
    previous: { className: 'bg-navy-100 text-navy-600', icon: chipWaitingIcon },
};

export const DocumentChip = ({
    tone,
    children,
}: {
    tone: DocumentChipTone;
    children: React.ReactNode;
}) => {
    const style = CHIP_STYLES[tone];

    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center gap-[5px] rounded-full px-[9px] py-[5px] text-xs leading-4 font-semibold tracking-[0.002em] whitespace-nowrap ${style.className}`}
        >
            <img
                src={style.icon}
                alt=""
                aria-hidden="true"
                className="size-[13px] shrink-0"
                draggable={false}
            />
            {children}
        </span>
    );
};

export const DocumentStatusChip = ({
    status,
}: {
    status: DocumentReviewStatus;
}) => {
    const spec = DOCUMENT_STATUS_CHIPS[status];

    return <DocumentChip tone={spec.tone}>{spec.label}</DocumentChip>;
};

export const PreviousVersionChip = () => (
    <DocumentChip tone="previous">Versi sebelumnya</DocumentChip>
);
