// shortcut: campus-wide WIB timezone, revisit when users can select another timezone
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

const parseDate = (value: string | null | undefined) => {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
};

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TIME_ZONE,
        ...options,
    }).format(date);

export const formatLongDate = (value: string | null | undefined) => {
    const date = parseDate(value);

    return date
        ? format(date, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
          })
        : '-';
};

export const formatShortDate = (value: string | null | undefined) => {
    const date = parseDate(value);

    return date
        ? format(date, { day: 'numeric', month: 'short', year: 'numeric' })
        : '-';
};

export const formatTime = (value: string | null | undefined) => {
    const date = parseDate(value);

    return date
        ? format(date, {
              hour: '2-digit',
              minute: '2-digit',
              hourCycle: 'h23',
          })
        : '-';
};
