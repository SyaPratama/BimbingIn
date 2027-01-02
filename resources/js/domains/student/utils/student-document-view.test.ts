import { describe, expect, it } from 'vitest';
import type { StudentDocument } from '../types';
import {
    buildDocumentFooterNote,
    buildDocumentsHeaderLabel,
    buildStageOptions,
    buildUploadVersionInfo,
    canUploadNewVersion,
    DOCUMENT_STAGE_LABELS,
    DOCUMENT_STATUS_CHIPS,
    filterStudentDocuments,
    findDocumentForStage,
    formatDocumentDate,
    formatDocumentSize,
    getDocumentCounts,
    getDocumentFileKind,
    getDocumentVersions,
    getInitials,
    getLatestVersion,
    getNextVersionNumber,
    getReviewerComments,
    getUploadBlockedReason,
    validateDocumentFile,
} from './student-document-view';

const makeDocument = (
    overrides: Partial<StudentDocument> = {},
): StudentDocument => ({
    id: 'doc-1',
    supervision_id: 'sup-1',
    title: 'Bab 2 — Tinjauan Pustaka',
    stage: 'bab_2',
    latest_version_number: 3,
    review_status: 'revision_needed',
    ...overrides,
});

describe('student-document-view', () => {
    it('maps every review status to a chip label and tone', () => {
        expect(DOCUMENT_STATUS_CHIPS).toEqual({
            submitted: { label: 'Menunggu verifikasi', tone: 'waiting' },
            under_review: { label: 'Sedang ditinjau', tone: 'waiting' },
            revision_needed: { label: 'Perlu perbaikan', tone: 'revision' },
            approved: { label: 'Terverifikasi', tone: 'approved' },
        });
    });

    it('exposes readable stage labels', () => {
        expect(DOCUMENT_STAGE_LABELS.proposal).toBe('Proposal');
        expect(DOCUMENT_STAGE_LABELS.bab_1).toBe('BAB 1');
        expect(DOCUMENT_STAGE_LABELS.revisi_sidang).toBe('Revisi sidang');
    });

    it('formats file sizes in Indonesian units', () => {
        expect(formatDocumentSize(2.4 * 1024 * 1024)).toBe('2,4 MB');
        expect(formatDocumentSize(1024 * 1024)).toBe('1 MB');
        expect(formatDocumentSize(640 * 1024)).toBe('640 KB');
        expect(formatDocumentSize(0)).toBe('0 KB');
        expect(formatDocumentSize(null)).toBe('0 KB');
    });

    it('formats dates in Jakarta time without dots', () => {
        expect(formatDocumentDate('2026-12-12T10:00:00+07:00')).toBe(
            '12 Des 2026',
        );
        expect(formatDocumentDate('2026-11-25T18:00:00Z')).toBe('26 Nov 2026');
        expect(formatDocumentDate(null)).toBe('—');
        expect(formatDocumentDate('not-a-date')).toBe('—');
    });

    it('sorts versions descending and finds the latest', () => {
        const document = makeDocument({
            versions: [
                {
                    id: 'v1',
                    version_number: 1,
                    original_filename: 'v1.pdf',
                    file_size_bytes: 100,
                    sha256_hash: 'a',
                    uploader_note: null,
                    reviewer_note: null,
                    annotated: false,
                    created_at: null,
                },
                {
                    id: 'v3',
                    version_number: 3,
                    original_filename: 'v3.pdf',
                    file_size_bytes: 300,
                    sha256_hash: 'c',
                    uploader_note: null,
                    reviewer_note: null,
                    annotated: false,
                    created_at: null,
                },
                {
                    id: 'v2',
                    version_number: 2,
                    original_filename: 'v2.pdf',
                    file_size_bytes: 200,
                    sha256_hash: 'b',
                    uploader_note: null,
                    reviewer_note: null,
                    annotated: false,
                    created_at: null,
                },
            ],
        });

        expect(getDocumentVersions(document).map((v) => v.id)).toEqual([
            'v3',
            'v2',
            'v1',
        ]);
        expect(getLatestVersion(document)?.id).toBe('v3');
        expect(getLatestVersion(makeDocument())).toBeNull();
    });

    it('counts and filters documents', () => {
        const documents = [
            makeDocument({ id: 'a', review_status: 'revision_needed' }),
            makeDocument({ id: 'b', review_status: 'approved' }),
            makeDocument({ id: 'c', review_status: 'approved' }),
            makeDocument({ id: 'd', review_status: 'submitted' }),
        ];

        expect(getDocumentCounts(documents)).toEqual({
            total: 4,
            revisionNeeded: 1,
            approved: 2,
        });
        expect(filterStudentDocuments(documents, 'all')).toHaveLength(4);
        expect(
            filterStudentDocuments(documents, 'revision_needed').map(
                (doc) => doc.id,
            ),
        ).toEqual(['a']);
        expect(
            filterStudentDocuments(documents, 'approved').map((doc) => doc.id),
        ).toEqual(['b', 'c']);
    });

    it('collects non-empty reviewer notes from newest version first', () => {
        const document = makeDocument({
            versions: [
                {
                    id: 'v1',
                    version_number: 1,
                    original_filename: 'v1.pdf',
                    file_size_bytes: 100,
                    sha256_hash: 'a',
                    uploader_note: null,
                    reviewer_note: '   ',
                    annotated: false,
                    created_at: '2026-10-10T10:00:00+07:00',
                },
                {
                    id: 'v2',
                    version_number: 2,
                    original_filename: 'v2.pdf',
                    file_size_bytes: 200,
                    sha256_hash: 'b',
                    uploader_note: null,
                    reviewer_note: 'Perbaiki bab 2.',
                    annotated: false,
                    created_at: '2026-11-24T10:00:00+07:00',
                },
            ],
        });

        const comments = getReviewerComments(document);

        expect(comments).toHaveLength(1);
        expect(comments[0]).toMatchObject({
            versionId: 'v2',
            versionNumber: 2,
            note: 'Perbaiki bab 2.',
        });
    });

    it('builds footer notes for each review status', () => {
        const version = {
            id: 'v3',
            version_number: 3,
            original_filename: 'v3.pdf',
            file_size_bytes: 100,
            sha256_hash: 'a',
            uploader_note: null,
            reviewer_note: 'Mohon lengkapi.',
            annotated: false,
            created_at: '2026-12-12T10:00:00+07:00',
        };

        expect(
            buildDocumentFooterNote(
                makeDocument({
                    review_status: 'approved',
                    versions: [{ ...version, reviewer_note: null }],
                }),
            ),
        ).toBe('Disetujui 12 Des 2026');

        expect(
            buildDocumentFooterNote(
                makeDocument({
                    review_status: 'approved',
                    versions: [],
                }),
            ),
        ).toBe('Disetujui');

        expect(
            buildDocumentFooterNote(
                makeDocument({
                    review_status: 'revision_needed',
                    versions: [
                        version,
                        { ...version, id: 'v2', reviewer_note: 'Revisi lagi.' },
                    ],
                }),
            ),
        ).toBe('2 komentar dosen');

        expect(
            buildDocumentFooterNote(
                makeDocument({
                    review_status: 'revision_needed',
                    versions: [{ ...version, reviewer_note: null }],
                }),
            ),
        ).toBe('Perlu ditindaklanjuti');

        expect(
            buildDocumentFooterNote(
                makeDocument({ review_status: 'submitted' }),
            ),
        ).toBe('Menunggu review');
    });

    it('builds the header label from document counts', () => {
        expect(buildDocumentsHeaderLabel([])).toBe('Belum ada dokumen');
        expect(
            buildDocumentsHeaderLabel([
                makeDocument({ id: 'a', review_status: 'approved' }),
                makeDocument({ id: 'b', review_status: 'submitted' }),
            ]),
        ).toBe('2 dokumen');
        expect(
            buildDocumentsHeaderLabel([
                makeDocument({ id: 'a', review_status: 'approved' }),
                makeDocument({ id: 'b', review_status: 'revision_needed' }),
            ]),
        ).toBe('2 dokumen · 1 perlu revisi');
    });

    it('allows new versions only for revision_needed documents', () => {
        expect(
            canUploadNewVersion(
                makeDocument({ review_status: 'revision_needed' }),
            ),
        ).toBe(true);
        expect(
            canUploadNewVersion(makeDocument({ review_status: 'approved' })),
        ).toBe(false);
        expect(canUploadNewVersion(null)).toBe(false);

        expect(getUploadBlockedReason(null)).toBeNull();
        expect(
            getUploadBlockedReason(
                makeDocument({ review_status: 'revision_needed' }),
            ),
        ).toBeNull();
        expect(
            getUploadBlockedReason(makeDocument({ review_status: 'approved' })),
        ).toContain('disetujui');
        expect(
            getUploadBlockedReason(
                makeDocument({ review_status: 'submitted' }),
            ),
        ).toContain('verifikasi');
        expect(
            getUploadBlockedReason(
                makeDocument({ review_status: 'under_review' }),
            ),
        ).toContain('ditinjau');
    });

    it('calculates the next version number', () => {
        expect(getNextVersionNumber(null)).toBe(1);
        expect(
            getNextVersionNumber(makeDocument({ latest_version_number: 2 })),
        ).toBe(3);
        expect(
            getNextVersionNumber(
                makeDocument({
                    latest_version_number: 2,
                    versions: [
                        {
                            id: 'v4',
                            version_number: 4,
                            original_filename: 'v4.pdf',
                            file_size_bytes: 100,
                            sha256_hash: 'a',
                            uploader_note: null,
                            reviewer_note: null,
                            annotated: false,
                            created_at: null,
                        },
                    ],
                }),
            ),
        ).toBe(5);
    });

    it('finds a document by supervision and stage', () => {
        const documents = [
            makeDocument({ id: 'a', supervision_id: 'sup-1', stage: 'bab_2' }),
            makeDocument({ id: 'b', supervision_id: 'sup-2', stage: 'bab_2' }),
        ];

        expect(findDocumentForStage(documents, 'sup-1', 'bab_2')?.id).toBe('a');
        expect(findDocumentForStage(documents, 'sup-1', 'bab_3')).toBeNull();
    });

    it('validates PDF and DOCX files against type and size limits', () => {
        expect(validateDocumentFile(null)).toBe(
            'Pilih berkas PDF atau DOCX terlebih dahulu.',
        );

        const docxMime =
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const makeFile = (
            name: string,
            type = 'application/pdf',
            size = 1024,
        ) => {
            const file = new File(['%PDF'], name, { type });
            Object.defineProperty(file, 'size', { value: size });
            return file;
        };

        expect(validateDocumentFile(makeFile('bab.pdf'))).toBeNull();
        expect(validateDocumentFile(makeFile('bab.pdf', ''))).toBeNull();
        expect(validateDocumentFile(makeFile('bab.docx', docxMime))).toBeNull();
        expect(
            validateDocumentFile(makeFile('bab.docx', 'application/zip')),
        ).toBeNull();
        expect(validateDocumentFile(makeFile('bab.docx', ''))).toBeNull();

        const invalidType = 'Berkas harus berupa PDF atau DOCX.';

        expect(
            validateDocumentFile(makeFile('bab.docx', 'application/msword')),
        ).toBe(invalidType);
        expect(
            validateDocumentFile(makeFile('bab.doc', 'application/msword')),
        ).toBe(invalidType);
        expect(validateDocumentFile(makeFile('bab.pdf', 'text/plain'))).toBe(
            invalidType,
        );
        expect(
            validateDocumentFile(makeFile('bab.docx', 'application/pdf')),
        ).toBe(invalidType);

        expect(
            validateDocumentFile(makeFile('bab.pdf', 'application/pdf', 0)),
        ).toBe('Berkas kosong atau rusak.');
        expect(
            validateDocumentFile(
                makeFile('bab.pdf', 'application/pdf', 25 * 1024 * 1024 + 1),
            ),
        ).toBe('Ukuran berkas melebihi batas 25 MB.');
        expect(
            validateDocumentFile(
                makeFile('bab.pdf', 'application/pdf', 25 * 1024 * 1024),
            ),
        ).toBeNull();
    });

    it('detects document file kinds from file names', () => {
        expect(getDocumentFileKind('bab2-v3.pdf')).toBe('PDF');
        expect(getDocumentFileKind('bab2-v3.DOCX')).toBe('DOCX');
        expect(getDocumentFileKind(null)).toBe('PDF');
        expect(getDocumentFileKind('tanpa-ekstensi')).toBe('PDF');
    });

    it('builds the upload version info string', () => {
        expect(buildUploadVersionInfo(1, null)).toBe('Versi 1 · PDF atau DOCX');
        expect(
            buildUploadVersionInfo(4, {
                name: 'bab2-v4.pdf',
                size: 2.4 * 1024 * 1024,
            }),
        ).toBe('Versi 4 · 2,4 MB · PDF');
        expect(
            buildUploadVersionInfo(2, {
                name: 'bab2-v2.docx',
                size: 640 * 1024,
            }),
        ).toBe('Versi 2 · 640 KB · DOCX');
    });

    it('derives initials while skipping dotted academic titles', () => {
        expect(getInitials('Dr. Budi Santoso, M.Kom.')).toBe('BS');
        expect(getInitials('Rina Prasetya')).toBe('RP');
        expect(getInitials('Rina')).toBe('R');
        expect(getInitials('   ')).toBe('M');
    });

    it('builds stage options with disabled stages for locked documents', () => {
        const documents = [
            makeDocument({
                id: 'approved-proposal',
                stage: 'proposal',
                title: 'Proposal Penelitian',
                review_status: 'approved',
                latest_version_number: 2,
            }),
            makeDocument({
                id: 'revisi-bab-2',
                stage: 'bab_2',
                title: 'Bab 2 — Tinjauan Pustaka',
                review_status: 'revision_needed',
                latest_version_number: 3,
            }),
        ];

        const options = buildStageOptions(documents, 'sup-1');
        const proposal = options.find((option) => option.value === 'proposal');
        const bab1 = options.find((option) => option.value === 'bab_1');
        const bab2 = options.find((option) => option.value === 'bab_2');

        expect(proposal).toMatchObject({
            label: 'Proposal',
            disabled: true,
            hint: 'Terverifikasi',
        });
        expect(proposal?.existingDocument?.id).toBe('approved-proposal');
        expect(bab1).toMatchObject({
            disabled: false,
            hint: null,
            existingDocument: null,
        });
        expect(bab2).toMatchObject({
            disabled: false,
            hint: 'Perlu perbaikan',
        });
        expect(bab2?.existingDocument?.id).toBe('revisi-bab-2');
    });
});
