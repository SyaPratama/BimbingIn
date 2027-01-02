export const saveBlobAsFile = (blob: Blob, filename: string): void => {
    if (
        typeof window === 'undefined' ||
        typeof document === 'undefined' ||
        typeof window.URL?.createObjectURL !== 'function'
    ) {
        return;
    }

    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename || 'dokumen.pdf';
    link.rel = 'noopener';
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
    }, 0);
};
