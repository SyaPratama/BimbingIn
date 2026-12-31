import { http, HttpResponse } from 'msw';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    DocumentReviewDecision,
    ExportFormat,
} from '@/shared/constants/enums';
import type {
    ApiMeta,
    AvailabilityRule,
    BatchVerifyRequest,
    BatchVerifyResult,
    DocumentSummary,
    DownloadLink,
    LoginData,
    LogbookEntry,
    LogoutData,
    Pagination,
    SessionCancelRequest,
    SessionDecisionRequest,
    SessionDetail,
    SuccessEnvelope,
    TemporaryDownloadData,
} from '@/shared/types';
import {
    mockAvailabilityRules,
    mockAvailabilities,
    mockBadges,
    mockDocuments,
    mockLecturerDashboard,
    mockLecturerStudents,
    mockLogbook,
    mockNote,
    mockPendingSessionCard,
    mockSessionDetail,
    mockSessions,
    mockStudentDashboard,
    mockStudentProfile,
    mockSupervisions,
} from './data';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function success<T>(
    data: T,
    message = 'OK',
    meta: Partial<ApiMeta> = {},
): SuccessEnvelope<T> {
    return {
        success: true,
        message,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            badges: mockBadges,
            ...meta,
        },
    };
}

function paginate<T>(
    items: T[],
    request: Request,
    defaults: { perPage?: number } = {},
): { items: T[]; pagination: Pagination } {
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const requestedPerPage =
        Number(url.searchParams.get('per_page')) || defaults.perPage || 20;
    const perPage = Math.min(100, Math.max(1, requestedPerPage));
    const total = items.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const start = (page - 1) * perPage;

    return {
        items: items.slice(start, start + perPage),
        pagination: {
            current_page: page,
            per_page: perPage,
            total,
            last_page: lastPage,
        },
    };
}

function temporaryDownload(versionId: string): TemporaryDownloadData {
    return {
        url: `https://storage.example.test/download/${versionId}?signature=mock`,
        expires_in_minutes: 10,
    };
}

function formString(formData: FormData, key: string): string | null {
    const value = formData.get(key);
    return typeof value === 'string' ? value : null;
}

function buildDownloadLink(versionId: string): DownloadLink {
    return {
        version_id: versionId,
        variant: 'original',
        url: `/api/v1/documents/versions/${versionId}/download`,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    };
}

export const handlers = [
    http.get(
        `${API_BASE}/sanctum/csrf-cookie`,
        () => new HttpResponse(null, { status: 204 }),
    ),

    http.post(`${API_BASE}${API_ENDPOINTS.AUTH.SPA_LOGIN}`, () => {
        const data: LoginData = {
            user: mockStudentProfile,
            auth_mode: 'spa_cookie',
            access_token: null,
            token_type: null,
            expires_at: null,
        };

        return HttpResponse.json(success(data, 'Login berhasil'));
    }),

    http.post(`${API_BASE}${API_ENDPOINTS.AUTH.MOBILE_LOGIN}`, () => {
        const data: LoginData = {
            user: mockStudentProfile,
            auth_mode: 'mobile_bearer',
            access_token: 'mock-mobile-token',
            token_type: 'Bearer',
            expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        };

        return HttpResponse.json(success(data, 'Login berhasil'));
    }),

    http.post(`${API_BASE}${API_ENDPOINTS.AUTH.LOGOUT}`, () => {
        const data: LogoutData = { revoked_device_count: 0 };
        return HttpResponse.json(success(data, 'Logout berhasil'));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.DASHBOARD}`, () => {
        return HttpResponse.json(success(mockStudentDashboard));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.SUPERVISIONS}`, () => {
        return HttpResponse.json(success(mockSupervisions));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.AVAILABILITIES}`, () => {
        return HttpResponse.json(success(mockAvailabilities));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`, ({ request }) => {
        const url = new URL(request.url);
        const statuses = url.searchParams.getAll('status');
        const supervisionId = url.searchParams.get('supervision_id');
        const dateFrom = url.searchParams.get('date_from');
        const dateTo = url.searchParams.get('date_to');

        const filtered = mockSessions.filter((session) => {
            if (statuses.length > 0 && !statuses.includes(session.status)) {
                return false;
            }
            if (supervisionId && session.supervision_id !== supervisionId) {
                return false;
            }
            if (dateFrom && session.scheduled_at.slice(0, 10) < dateFrom) {
                return false;
            }
            if (dateTo && session.scheduled_at.slice(0, 10) > dateTo) {
                return false;
            }
            return true;
        });

        const { items, pagination } = paginate(filtered, request);
        return HttpResponse.json(success(items, 'OK', { pagination }));
    }),

    http.post(
        `${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`,
        async ({ request }) => {
            const body = (await request.json()) as Partial<SessionDetail>;
            const created: SessionDetail = {
                ...mockSessionDetail,
                id: mockPendingSessionCard.id,
                topic: body.topic ?? mockPendingSessionCard.topic,
                scheduled_at:
                    body.scheduled_at ?? mockPendingSessionCard.scheduled_at,
                duration_minutes:
                    body.duration_minutes ??
                    mockPendingSessionCard.duration_minutes,
                mode: body.mode ?? mockPendingSessionCard.mode,
                location_or_url:
                    body.location_or_url ??
                    mockPendingSessionCard.location_or_url,
                agenda_notes:
                    body.agenda_notes ?? mockSessionDetail.agenda_notes,
                status: 'pending',
                status_badge: { label: 'Menunggu', variant: 'warning' },
                can_cancel: true,
                note: null,
            };

            return HttpResponse.json(
                success(created, 'Sesi berhasil diajukan'),
                { status: 201 },
            );
        },
    ),

    http.get(
        `${API_BASE}${API_ENDPOINTS.STUDENT.SESSION_DETAILS}`,
        ({ params }) => {
            const sessionId = String(params.sessionId);
            const found =
                sessionId === mockSessionDetail.id
                    ? mockSessionDetail
                    : sessionId === mockPendingSessionCard.id
                      ? {
                            ...mockSessionDetail,
                            ...mockPendingSessionCard,
                            note: null,
                        }
                      : {
                            ...mockSessionDetail,
                            id: sessionId,
                        };

            return HttpResponse.json(success(found));
        },
    ),

    http.patch(
        `${API_BASE}${API_ENDPOINTS.STUDENT.SESSION_CANCEL}`,
        async ({ request }) => {
            const body = (await request.json()) as SessionCancelRequest;
            const cancelled: SessionDetail = {
                ...mockSessionDetail,
                status: 'cancelled',
                status_reason: body.reason ?? 'Dibatalkan oleh mahasiswa',
                status_badge: { label: 'Dibatalkan', variant: 'danger' },
                can_cancel: false,
            };

            return HttpResponse.json(success(cancelled, 'Sesi dibatalkan'));
        },
    ),

    http.post(
        `${API_BASE}${API_ENDPOINTS.STUDENT.SESSION_NOTES}`,
        async ({ request }) => {
            const body = (await request.json()) as {
                discussion_summary?: string;
                next_action_plan?: string;
                action?: 'draft' | 'submit';
            };
            const isDraft = body.action === 'draft';
            const note = {
                ...mockNote,
                discussion_summary:
                    body.discussion_summary ?? mockNote.discussion_summary,
                next_action_plan:
                    body.next_action_plan ?? mockNote.next_action_plan,
                verification_status: isDraft
                    ? ('draft' as const)
                    : ('submitted' as const),
                submitted_at: isDraft ? null : new Date().toISOString(),
            };

            return HttpResponse.json(
                success(note, 'Catatan berhasil disimpan'),
            );
        },
    ),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.LOGBOOK}`, () => {
        return HttpResponse.json(success(mockLogbook));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.DOCUMENTS}`, ({ request }) => {
        const url = new URL(request.url);
        const stage = url.searchParams.get('stage');
        const reviewStatus = url.searchParams.get('review_status');
        const supervisionId = url.searchParams.get('supervision_id');

        const filtered = mockDocuments.filter((document) => {
            if (stage && document.stage !== stage) return false;
            if (reviewStatus && document.review_status !== reviewStatus) {
                return false;
            }
            if (supervisionId && document.supervision_id !== supervisionId) {
                return false;
            }
            return true;
        });

        const { items, pagination } = paginate(filtered, request);
        return HttpResponse.json(success(items, 'OK', { pagination }));
    }),

    http.post(
        `${API_BASE}${API_ENDPOINTS.STUDENT.DOCUMENTS}`,
        async ({ request }) => {
            const formData = await request.formData();
            const stage = formString(formData, 'stage') || 'proposal';
            const title = formString(formData, 'title') || 'Dokumen Skripsi';
            const uploaderNote = formString(formData, 'uploader_note');
            const file = formData.get('file');
            const fileName =
                file instanceof File && file.name ? file.name : 'dokumen.pdf';
            const fileSize = file instanceof File ? file.size : 1024;
            const uploaded: DocumentSummary = {
                id: mockDocuments[0].id,
                supervision_id: mockDocuments[0].supervision_id,
                title,
                stage: stage as DocumentSummary['stage'],
                latest_version_number: 1,
                review_status: 'submitted',
                versions: [
                    {
                        id: mockDocuments[0].versions?.[0]?.id ?? '',
                        document_id: mockDocuments[0].id,
                        version_number: 1,
                        original_filename: fileName,
                        mime_type: 'application/pdf',
                        file_size_bytes: Math.max(1, fileSize),
                        sha256_hash: 'c'.repeat(64),
                        uploader_note: uploaderNote,
                        reviewer_note: null,
                        uploaded_at: new Date().toISOString(),
                        downloads: [
                            buildDownloadLink(
                                mockDocuments[0].versions?.[0]?.id ?? '',
                            ),
                        ],
                    },
                ],
            };

            return HttpResponse.json(
                success(uploaded, 'Dokumen berhasil diunggah'),
                { status: 201 },
            );
        },
    ),

    http.get(`${API_BASE}${API_ENDPOINTS.LECTURER.DASHBOARD}`, () => {
        return HttpResponse.json(success(mockLecturerDashboard));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.LECTURER.STUDENTS}`, () => {
        return HttpResponse.json(success(mockLecturerStudents));
    }),

    http.get(`${API_BASE}${API_ENDPOINTS.LECTURER.SUPERVISIONS}`, () => {
        return HttpResponse.json(success(mockSupervisions));
    }),

    http.put(
        `${API_BASE}${API_ENDPOINTS.LECTURER.AVAILABILITIES}`,
        async ({ request }) => {
            const body = (await request.json()) as {
                availabilities?: Array<
                    Omit<AvailabilityRule, 'id' | 'is_active'> & {
                        id?: string;
                        is_active?: boolean;
                    }
                >;
            };

            const rules: AvailabilityRule[] = (
                body.availabilities ?? mockAvailabilityRules
            ).map((rule, index) => ({
                ...rule,
                id:
                    rule.id ??
                    mockAvailabilityRules[index]?.id ??
                    mockAvailabilityRules[0].id,
                is_active: rule.is_active ?? true,
            }));

            return HttpResponse.json(
                success(rules, 'Ketersediaan berhasil diperbarui'),
            );
        },
    ),

    http.patch(
        `${API_BASE}${API_ENDPOINTS.LECTURER.SESSION_DECIDE}`,
        async ({ request }) => {
            const body = (await request.json()) as SessionDecisionRequest;
            const statusMap = {
                approved: 'approved',
                rejected: 'rejected',
                rescheduled: 'rescheduled',
                no_show: 'no_show',
            } as const;
            const badgeMap = {
                approved: { label: 'Disetujui', variant: 'success' as const },
                rejected: { label: 'Ditolak', variant: 'danger' as const },
                rescheduled: {
                    label: 'Dijadwalkan Ulang',
                    variant: 'info' as const,
                },
                no_show: { label: 'Tidak Hadir', variant: 'warning' as const },
            };
            const decision = body.decision ?? 'approved';

            const decided: SessionDetail = {
                ...mockSessionDetail,
                ...(body.rescheduled_at
                    ? {
                          scheduled_at: body.rescheduled_at,
                      }
                    : {}),
                ...(body.duration_minutes
                    ? { duration_minutes: body.duration_minutes }
                    : {}),
                ...(body.mode ? { mode: body.mode } : {}),
                ...(body.location_or_url !== undefined
                    ? { location_or_url: body.location_or_url }
                    : {}),
                status: statusMap[decision],
                status_reason: body.status_reason ?? null,
                status_badge: badgeMap[decision],
                decided_at: new Date().toISOString(),
            };

            return HttpResponse.json(
                success(decided, 'Keputusan sesi berhasil disimpan'),
            );
        },
    ),

    http.patch(
        `${API_BASE}${API_ENDPOINTS.LECTURER.NOTE_VERIFY}`,
        async ({ request }) => {
            const body = (await request.json()) as {
                decision?: 'verified' | 'revision_needed';
                lecturer_feedback?: string | null;
            };
            const decision = body.decision ?? 'verified';
            const verified = {
                ...mockNote,
                verification_status: decision,
                lecturer_feedback: body.lecturer_feedback ?? null,
                verified_at:
                    decision === 'verified' ? new Date().toISOString() : null,
            };

            return HttpResponse.json(
                success(verified, 'Catatan berhasil diverifikasi'),
            );
        },
    ),

    http.get(`${API_BASE}${API_ENDPOINTS.LECTURER.LOGBOOK}`, ({ request }) => {
        const url = new URL(request.url);
        const verificationStatus = url.searchParams.get('verification_status');
        const filtered: LogbookEntry[] = verificationStatus
            ? mockLogbook.filter(
                  (entry) =>
                      entry.note?.verification_status === verificationStatus,
              )
            : mockLogbook;

        return HttpResponse.json(success(filtered));
    }),

    http.post(
        `${API_BASE}${API_ENDPOINTS.LECTURER.LOGBOOK_BATCH_VERIFY}`,
        async ({ request }) => {
            const body = (await request.json()) as BatchVerifyRequest;
            const requested = body.note_ids?.length ?? 0;
            const result: BatchVerifyResult = {
                requested,
                verified: body.decision === 'verified' ? requested : 0,
                revision_needed:
                    body.decision === 'revision_needed' ? requested : 0,
                skipped: 0,
            };

            return HttpResponse.json(
                success(result, 'Catatan berhasil diverifikasi secara massal'),
            );
        },
    ),

    http.get(
        `${API_BASE}${API_ENDPOINTS.LECTURER.LOGBOOK_EXPORT}`,
        ({ request }) => {
            const url = new URL(request.url);
            const format: ExportFormat =
                url.searchParams.get('format') === 'xlsx' ? 'xlsx' : 'pdf';
            const contentType =
                format === 'xlsx'
                    ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    : 'application/pdf';
            const filename =
                format === 'xlsx'
                    ? 'logbook-bimbingan.xlsx'
                    : 'logbook-bimbingan.pdf';

            return new HttpResponse(new Blob(['mock export']), {
                status: 200,
                headers: {
                    'Content-Type': contentType,
                    'Content-Disposition': `attachment; filename="${filename}"`,
                },
            });
        },
    ),

    http.get(
        `${API_BASE}${API_ENDPOINTS.LECTURER.DOCUMENTS}`,
        ({ request }) => {
            const url = new URL(request.url);
            const reviewStatus = url.searchParams.get('review_status');
            const stage = url.searchParams.get('stage');

            const filtered = mockDocuments.filter((document) => {
                if (reviewStatus && document.review_status !== reviewStatus) {
                    return false;
                }
                if (stage && document.stage !== stage) return false;
                return true;
            });

            const { items, pagination } = paginate(filtered, request);
            return HttpResponse.json(success(items, 'OK', { pagination }));
        },
    ),

    http.post(
        `${API_BASE}${API_ENDPOINTS.LECTURER.DOCUMENT_REVIEW}`,
        async ({ params, request }) => {
            const formData = await request.formData();
            const decision = (formString(formData, 'decision') ||
                'under_review') as DocumentReviewDecision;
            const documentId = String(params.documentId);
            const document =
                mockDocuments.find((item) => item.id === documentId) ??
                mockDocuments[0];

            return HttpResponse.json(
                success(
                    {
                        ...document,
                        review_status: decision,
                    },
                    'Review dokumen berhasil disimpan',
                ),
            );
        },
    ),

    http.get(`${API_BASE}${API_ENDPOINTS.DOCUMENTS.DETAIL}`, ({ params }) => {
        const documentId = String(params.documentId);
        const document =
            mockDocuments.find((item) => item.id === documentId) ??
            mockDocuments[0];

        return HttpResponse.json(success(document));
    }),

    http.get(
        `${API_BASE}${API_ENDPOINTS.DOCUMENTS.VERSION_URL}`,
        ({ params }) => {
            return HttpResponse.json(
                success(temporaryDownload(String(params.versionId))),
            );
        },
    ),

    http.get(
        `${API_BASE}${API_ENDPOINTS.DOCUMENTS.VERSION_DOWNLOAD}`,
        ({ params }) => {
            return HttpResponse.json(
                success(temporaryDownload(String(params.versionId))),
            );
        },
    ),
];
