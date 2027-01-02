import { Head, Link, usePage } from '@inertiajs/react';
import { FileText, Loader2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import type { StudentDocument } from '@/domains/student/types';
import {
    useStudentDocuments,
    useStudentSupervisions,
    useUploadStudentDocument,
} from '@/domains/student/hooks/use-student-portal';
import type { DocumentStage } from '@/shared/constants/enums';
import {
    buildStageOptions,
    buildUploadVersionInfo,
    canUploadNewVersion,
    findDocumentForStage,
    formatDocumentSize,
    getDocumentFileKind,
    getNextVersionNumber,
    getSupervisionRoleLabel,
    getUploadBlockedReason,
    validateDocumentFile,
} from '@/domains/student/utils/student-document-view';
import { documents as documentsRoute } from '@/routes/student';
import { show as documentShowRoute } from '@/routes/student/documents';
import { Skeleton } from '@/components/ui/skeleton';
import { FILE_UPLOAD_CONFIG, SUCCESS_MESSAGES } from '@/shared/constants/api';
import {
    getValidationErrors,
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

type Props = {
    documentId: string | null;
};

const FIELD_BASE =
    'w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] transition-colors focus-visible:border-navy-600 focus-visible:ring-2 focus-visible:ring-navy-600/20 focus-visible:outline-none aria-invalid:border-danger aria-invalid:ring-danger/20';

const Field = ({
    label,
    htmlFor,
    error,
    errorId,
    hint,
    hintId,
    children,
}: {
    label: string;
    htmlFor: string;
    error?: string;
    errorId: string;
    hint?: string;
    hintId?: string;
    children: React.ReactNode;
}) => (
    <div className="flex flex-col gap-1.5">
        <label
            htmlFor={htmlFor}
            className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
        >
            {label}
        </label>
        {children}
        {hint ? (
            <p
                id={hintId}
                className="text-xs leading-4 font-medium text-[#5A6A80]"
            >
                {hint}
            </p>
        ) : null}
        {error ? (
            <p
                id={errorId}
                role="alert"
                className="text-xs leading-4 font-medium text-danger"
            >
                {error}
            </p>
        ) : null}
    </div>
);

const FormSkeleton = () => (
    <div
        aria-busy="true"
        aria-label="Memuat formulir unggah"
        className="flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-7"
    >
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-[124px] w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-[104px] w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-full" />
    </div>
);

const StateCard = ({
    title,
    description,
    actionHref,
    actionLabel,
}: {
    title: string;
    description: string;
    actionHref: string;
    actionLabel: string;
}) => (
    <main className="flex flex-1 flex-col gap-3 px-4 pt-2 pb-7">
        <div
            role="status"
            className="flex flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-4"
        >
            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                {title}
            </h2>
            <p className="text-sm leading-5 text-[#46566B]">{description}</p>
        </div>
        <Link
            href={actionHref}
            className="inline-flex w-full items-center justify-center rounded-full bg-navy-800 px-5 py-3.5 text-center text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
        >
            {actionLabel}
        </Link>
    </main>
);

export default function StudentDocumentUpload({ documentId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const {
        data: supervisions = [],
        isLoading: supervisionsLoading,
        isError: supervisionsError,
        refetch: refetchSupervisions,
    } = useStudentSupervisions();
    const {
        data: documents = [],
        isLoading: documentsLoading,
        isError: documentsError,
        refetch: refetchDocuments,
    } = useStudentDocuments();
    const uploadMutation = useUploadStudentDocument();

    const [supervisionId, setSupervisionId] = useState('');
    const [stage, setStage] = useState<DocumentStage | ''>('');
    const [title, setTitle] = useState('');
    const [note, setNote] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [uploadedDocument, setUploadedDocument] =
        useState<StudentDocument | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const editDocument = documentId
        ? (documents.find((document) => document.id === documentId) ?? null)
        : null;

    useEffect(() => {
        if (editDocument) {
            setSupervisionId(editDocument.supervision_id);
            setStage(editDocument.stage);
            setTitle(editDocument.title);
            return;
        }

        if (supervisions.length === 1) {
            setSupervisionId(
                (previous) => previous || (supervisions[0]?.id ?? ''),
            );
        }
    }, [editDocument, supervisions]);

    useEffect(() => {
        if (editDocument || !stage || !supervisionId) {
            return;
        }

        const existing = findDocumentForStage(documents, supervisionId, stage);

        if (existing && !canUploadNewVersion(existing)) {
            setStage('');
        }
    }, [documents, editDocument, stage, supervisionId]);

    const documentsHref = documentsRoute({ current_team: teamSlug }).url;
    const detailHref = editDocument
        ? documentShowRoute({
              current_team: teamSlug,
              documentId: editDocument.id,
          }).url
        : documentsHref;
    const backHref = editDocument ? detailHref : documentsHref;

    const isLoading = supervisionsLoading || documentsLoading;
    const isError = supervisionsError || documentsError;

    const clearFieldError = (key: string) => {
        setFieldErrors((previous) => {
            if (!(key in previous)) {
                return previous;
            }

            const next = { ...previous };
            delete next[key];

            return next;
        });
    };

    const applyFile = (selected: File | null) => {
        if (!selected) {
            return;
        }

        const error = validateDocumentFile(selected);

        if (error) {
            setFile(null);
            setFieldErrors((previous) => ({ ...previous, file: error }));
            return;
        }

        setFile(selected);
        clearFieldError('file');
    };

    const handleFileInputChange = (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const selected = event.target.files?.[0] ?? null;
        applyFile(selected);
        event.target.value = '';
    };

    const handleDrop = (event: React.DragEvent<HTMLButtonElement>) => {
        event.preventDefault();
        setIsDragging(false);
        applyFile(event.dataTransfer.files?.[0] ?? null);
    };

    const header = <StudentAppBar title="Unggah dokumen" backHref={backHref} />;

    if (isLoading) {
        return (
            <>
                <Head title="Unggah dokumen" />
                <StudentSubpageFrame>
                    {header}
                    <FormSkeleton />
                </StudentSubpageFrame>
            </>
        );
    }

    if (isError) {
        return (
            <>
                <Head title="Unggah dokumen" />
                <StudentSubpageFrame>
                    {header}
                    <main className="flex flex-1 flex-col items-center gap-2 px-4 pt-6 text-center">
                        <div
                            role="alert"
                            className="flex w-full flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat data unggahan
                            </h2>
                            <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                Periksa koneksi internet lalu coba lagi.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    void refetchSupervisions();
                                    void refetchDocuments();
                                }}
                                className="mt-2 inline-flex items-center justify-center rounded-full bg-navy-800 px-6 py-3 text-sm leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                            >
                                Coba lagi
                            </button>
                        </div>
                    </main>
                </StudentSubpageFrame>
            </>
        );
    }

    if (documentId && !editDocument) {
        return (
            <>
                <Head title="Unggah dokumen" />
                <StudentSubpageFrame>
                    {header}
                    <StateCard
                        title="Dokumen tidak ditemukan"
                        description="Dokumen yang ingin kamu unggah ulang tidak tersedia atau sudah dihapus."
                        actionHref={documentsHref}
                        actionLabel="Kembali ke daftar dokumen"
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    if (editDocument && !canUploadNewVersion(editDocument)) {
        return (
            <>
                <Head title="Unggah dokumen" />
                <StudentSubpageFrame>
                    {header}
                    <StateCard
                        title={editDocument.title}
                        description={
                            getUploadBlockedReason(editDocument) ??
                            'Dokumen ini belum dapat diunggah ulang.'
                        }
                        actionHref={detailHref}
                        actionLabel="Kembali ke dokumen"
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    if (uploadedDocument) {
        const versionNum = uploadedDocument.latest_version_number;
        const uploadedHref = documentShowRoute({
            current_team: teamSlug,
            documentId: uploadedDocument.id,
        }).url;

        return (
            <>
                <Head title={`Versi ${versionNum} terunggah`} />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title={`Versi ${versionNum} terunggah`}
                        backHref={documentsHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title={`Versi ${versionNum} terunggah`}
                        description={`${uploadedDocument.title} berhasil diunggah dan menunggu tinjauan dosen pembimbing.`}
                        rows={[
                            {
                                icon: (
                                    <FileText
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Riwayat versi',
                                value: `${uploadedDocument.title} · Versi ${versionNum}${file ? ` · ${formatDocumentSize(file.size)}` : ''}`,
                            },
                        ]}
                        primaryAction={{
                            label: 'Lihat dokumen',
                            href: uploadedHref,
                        }}
                        secondaryAction={{
                            label: 'Kembali ke Dokumen',
                            href: documentsHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    if (supervisions.length === 0) {
        return (
            <>
                <Head title="Unggah dokumen" />
                <StudentSubpageFrame>
                    {header}
                    <StateCard
                        title="Belum ada bimbingan aktif"
                        description="Dokumen hanya dapat diunggah setelah dosen pembimbing ditetapkan."
                        actionHref={documentsHref}
                        actionLabel="Kembali ke daftar dokumen"
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    const existingDocument =
        !editDocument && stage && supervisionId
            ? findDocumentForStage(documents, supervisionId, stage)
            : null;
    const selectedDocument = editDocument ?? existingDocument;
    const targetVersion = getNextVersionNumber(selectedDocument);
    const isTitleReadOnly = Boolean(selectedDocument);
    const effectiveTitle = selectedDocument ? selectedDocument.title : title;
    const stageOptions = buildStageOptions(documents, supervisionId);
    const showSupervisionSelect = !editDocument && supervisions.length > 1;
    const isVersionFromExistingStage =
        Boolean(existingDocument) && !editDocument;

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (uploadMutation.isPending) {
            return;
        }

        setSubmitError(null);

        const errors: Record<string, string> = {};

        if (!supervisionId) {
            errors.supervision_id = 'Pilih dosen pembimbing.';
        }

        if (!stage) {
            errors.stage = 'Pilih tahap dokumen.';
        }

        const trimmedTitle = effectiveTitle.trim();

        if (!trimmedTitle) {
            errors.title = 'Nama dokumen wajib diisi.';
        } else if (trimmedTitle.length > 255) {
            errors.title = 'Nama dokumen maksimal 255 karakter.';
        }

        const fileError = validateDocumentFile(file);

        if (fileError) {
            errors.file = fileError;
        }

        const trimmedNote = note.trim();

        if (trimmedNote.length > 5000) {
            errors.uploader_note =
                'Catatan untuk dosen maksimal 5000 karakter.';
        }

        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return;
        }

        if (!file || !stage) {
            return;
        }

        uploadMutation.mutate(
            {
                supervision_id: supervisionId,
                stage,
                title: trimmedTitle,
                uploader_note: trimmedNote || null,
                file,
            },
            {
                onSuccess: (saved) => {
                    toast.success(SUCCESS_MESSAGES.DOCUMENT_UPLOADED);
                    setUploadedDocument(saved);
                },
                onError: (error) => {
                    const appError = handleApiError(error);
                    const validation = getValidationErrors(appError);

                    if (validation) {
                        const knownFields = [
                            'supervision_id',
                            'stage',
                            'title',
                            'uploader_note',
                            'file',
                        ];
                        const mapped: Record<string, string> = {};
                        const unmapped: string[] = [];

                        for (const [key, message] of Object.entries(
                            validation,
                        )) {
                            if (knownFields.includes(key)) {
                                mapped[key] = message;
                            } else {
                                unmapped.push(message);
                            }
                        }

                        setFieldErrors(mapped);

                        if (unmapped.length > 0) {
                            const message =
                                unmapped[0] ?? getUserFriendlyMessage(appError);
                            setSubmitError(message);
                            toast.error(message);
                        }

                        return;
                    }

                    const message = getUserFriendlyMessage(appError);
                    setSubmitError(message);
                    toast.error(message);
                },
            },
        );
    };

    const titleHint = isVersionFromExistingStage
        ? `Tahap ini sudah memiliki dokumen. Berkas baru akan disimpan sebagai versi ${targetVersion}.`
        : undefined;
    const titleDescribedBy =
        [
            titleHint ? 'document-title-hint' : null,
            fieldErrors.title ? 'document-title-error' : null,
        ]
            .filter(Boolean)
            .join(' ') || undefined;

    return (
        <>
            <Head title="Unggah dokumen" />
            <StudentSubpageFrame>
                {header}
                <main className="flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-7">
                    <p className="text-sm leading-5 text-[#46566B]">
                        Unggah versi terbaru agar dosen dapat meninjau
                        perubahan.
                    </p>

                    <form
                        noValidate
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-3.5"
                    >
                        <div className="flex flex-col gap-1.5">
                            <input
                                ref={fileInputRef}
                                id="document-file"
                                type="file"
                                accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx"
                                className="sr-only"
                                aria-label="Pilih berkas PDF atau DOCX"
                                aria-invalid={
                                    fieldErrors.file ? true : undefined
                                }
                                aria-describedby={
                                    fieldErrors.file
                                        ? 'document-file-error'
                                        : undefined
                                }
                                onChange={handleFileInputChange}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(event) => {
                                    event.preventDefault();
                                    setIsDragging(true);
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                aria-describedby={
                                    fieldErrors.file
                                        ? 'document-file-error'
                                        : undefined
                                }
                                className={`flex w-full flex-col gap-1 rounded-2xl border bg-navy-050 px-4 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 ${
                                    isDragging
                                        ? 'border-navy-600'
                                        : 'border-navy-100'
                                }`}
                            >
                                <span className="flex w-full items-center justify-center">
                                    <Upload
                                        className="size-5 text-navy-700"
                                        aria-hidden="true"
                                    />
                                </span>
                                {file ? (
                                    <>
                                        <span className="w-full text-sm leading-5 font-semibold break-all text-navy-700">
                                            {file.name}
                                        </span>
                                        <span className="w-full text-xs leading-[18px] text-[#46566B]">
                                            {formatDocumentSize(file.size)} ·{' '}
                                            {getDocumentFileKind(file.name)}
                                        </span>
                                        <span className="w-full text-xs leading-4 font-semibold text-navy-700">
                                            Ganti berkas
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-full text-sm leading-5 font-semibold text-navy-700">
                                            Pilih berkas dari perangkat
                                        </span>
                                        <span className="w-full text-xs leading-[18px] text-[#46566B]">
                                            PDF atau DOCX · maks.{' '}
                                            {
                                                FILE_UPLOAD_CONFIG.MAX_FILE_SIZE_MB
                                            }{' '}
                                            MB
                                        </span>
                                    </>
                                )}
                            </button>
                            {fieldErrors.file ? (
                                <p
                                    id="document-file-error"
                                    role="alert"
                                    className="text-xs leading-4 font-medium text-danger"
                                >
                                    {fieldErrors.file}
                                </p>
                            ) : null}
                        </div>

                        {showSupervisionSelect ? (
                            <Field
                                label="Dosen pembimbing"
                                htmlFor="document-supervision"
                                error={fieldErrors.supervision_id}
                                errorId="document-supervision-error"
                            >
                                <select
                                    id="document-supervision"
                                    value={supervisionId}
                                    onChange={(event) => {
                                        setSupervisionId(event.target.value);
                                        clearFieldError('supervision_id');
                                    }}
                                    aria-invalid={
                                        fieldErrors.supervision_id
                                            ? true
                                            : undefined
                                    }
                                    aria-describedby={
                                        fieldErrors.supervision_id
                                            ? 'document-supervision-error'
                                            : undefined
                                    }
                                    className={`${FIELD_BASE} h-12`}
                                >
                                    <option value="">
                                        Pilih dosen pembimbing
                                    </option>
                                    {supervisions.map((supervision) => (
                                        <option
                                            key={supervision.id}
                                            value={supervision.id}
                                        >
                                            {supervision.lecturer.name} —{' '}
                                            {getSupervisionRoleLabel(
                                                supervision.role_type,
                                            )}{' '}
                                            · {supervision.academic_period}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        ) : null}

                        {!editDocument ? (
                            <Field
                                label="Tahap dokumen"
                                htmlFor="document-stage"
                                error={fieldErrors.stage}
                                errorId="document-stage-error"
                            >
                                <select
                                    id="document-stage"
                                    value={stage}
                                    onChange={(event) => {
                                        setStage(
                                            event.target.value as
                                                | DocumentStage
                                                | '',
                                        );
                                        clearFieldError('stage');
                                    }}
                                    aria-invalid={
                                        fieldErrors.stage ? true : undefined
                                    }
                                    aria-describedby={
                                        fieldErrors.stage
                                            ? 'document-stage-error'
                                            : undefined
                                    }
                                    className={`${FIELD_BASE} h-12`}
                                >
                                    <option value="">
                                        Pilih tahap dokumen
                                    </option>
                                    {stageOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                            disabled={option.disabled}
                                        >
                                            {option.hint
                                                ? `${option.label} — ${option.hint}`
                                                : option.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        ) : null}

                        <Field
                            label="Nama dokumen"
                            htmlFor="document-title"
                            error={fieldErrors.title}
                            errorId="document-title-error"
                            hint={titleHint}
                            hintId="document-title-hint"
                        >
                            <input
                                id="document-title"
                                type="text"
                                value={effectiveTitle}
                                readOnly={isTitleReadOnly}
                                onChange={(event) => {
                                    setTitle(event.target.value);
                                    clearFieldError('title');
                                }}
                                placeholder="Contoh: BAB 2 — Tinjauan Pustaka"
                                maxLength={255}
                                aria-invalid={
                                    fieldErrors.title ? true : undefined
                                }
                                aria-describedby={titleDescribedBy}
                                className={`${FIELD_BASE} h-12 ${
                                    isTitleReadOnly
                                        ? 'bg-navy-050 text-[#46566B]'
                                        : ''
                                }`}
                            />
                        </Field>

                        <div className="flex flex-col gap-1.5">
                            <span
                                id="document-version-label"
                                className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                            >
                                Versi
                            </span>
                            <div
                                aria-labelledby="document-version-label"
                                aria-live="polite"
                                className="flex min-h-12 items-center rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D]"
                            >
                                {buildUploadVersionInfo(targetVersion, file)}
                            </div>
                        </div>

                        <Field
                            label="Catatan untuk dosen (opsional)"
                            htmlFor="document-note"
                            error={fieldErrors.uploader_note}
                            errorId="document-note-error"
                        >
                            <textarea
                                id="document-note"
                                rows={4}
                                value={note}
                                onChange={(event) => {
                                    setNote(event.target.value);
                                    clearFieldError('uploader_note');
                                }}
                                placeholder="Sudah diperbarui sesuai masukan pada pertemuan 8 Des."
                                maxLength={5000}
                                aria-invalid={
                                    fieldErrors.uploader_note ? true : undefined
                                }
                                aria-describedby={
                                    fieldErrors.uploader_note
                                        ? 'document-note-error'
                                        : undefined
                                }
                                className={`${FIELD_BASE} min-h-[104px] resize-y py-3`}
                            />
                        </Field>

                        {submitError ? (
                            <p
                                role="alert"
                                className="rounded-xl border border-danger/30 bg-white px-3.5 py-3 text-sm leading-5 text-danger"
                            >
                                {submitError}
                            </p>
                        ) : null}

                        <div className="flex flex-col gap-2">
                            <button
                                type="submit"
                                disabled={uploadMutation.isPending}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 py-3.5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {uploadMutation.isPending ? (
                                    <>
                                        <Loader2
                                            className="size-[18px] animate-spin"
                                            aria-hidden="true"
                                        />
                                        Mengunggah…
                                    </>
                                ) : selectedDocument ? (
                                    `Unggah versi ${targetVersion}`
                                ) : (
                                    'Unggah dokumen'
                                )}
                            </button>
                            <Link
                                href={backHref}
                                className="inline-flex w-full items-center justify-center rounded-full px-5 py-3.5 text-center text-[15px] leading-5 font-semibold text-navy-700 transition-colors hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                            >
                                Batal
                            </Link>
                        </div>
                    </form>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
