import { API_ENDPOINTS } from '@/shared/constants/api';
import type { DocumentReviewDecision } from '@/shared/constants/enums';
import type {
    DocumentListResponse,
    DocumentResponse,
    DocumentSummary,
    LecturerStudent,
    LecturerStudentsResponse,
} from '@/shared/types/api';
import { httpClient } from '@/shared/utils/http-client';

export type LecturerDocumentPageData = {
    documents: DocumentSummary[];
    students: LecturerStudent[];
};

export const fetchLecturerDocumentsPage =
    async (): Promise<LecturerDocumentPageData> => {
        const [documentsResponse, studentsResponse] = await Promise.all([
            httpClient.get<DocumentListResponse>(
                API_ENDPOINTS.LECTURER.DOCUMENTS,
            ),
            httpClient.get<LecturerStudentsResponse>(
                API_ENDPOINTS.LECTURER.STUDENTS,
            ),
        ]);

        return {
            documents: documentsResponse.data,
            students: studentsResponse.data.students,
        };
    };

export const reviewLecturerDocument = async ({
    documentId,
    decision,
    reviewerNote,
    annotatedFile,
}: {
    documentId: string;
    decision: DocumentReviewDecision;
    reviewerNote?: string;
    annotatedFile?: File | null;
}): Promise<DocumentSummary> => {
    const formData = new FormData();
    formData.append('decision', decision);
    const trimmedNote = reviewerNote?.trim();
    if (trimmedNote) {
        formData.append('reviewer_note', trimmedNote);
    }
    if (annotatedFile) {
        formData.append('annotated_file', annotatedFile);
    }

    const response = await httpClient.post<DocumentResponse, FormData>(
        API_ENDPOINTS.LECTURER.DOCUMENT_REVIEW.replace(
            ':documentId',
            documentId,
        ),
        formData,
    );

    return response.data;
};

export const downloadLecturerDocument = (
    versionId: string,
    variant: 'original' | 'annotated' = 'original',
) =>
    httpClient.get<Blob>(
        API_ENDPOINTS.DOCUMENTS.VERSION_DOWNLOAD.replace(
            ':versionId',
            versionId,
        ),
        {
            params:
                variant === 'annotated' ? { variant: 'annotated' } : undefined,
            responseType: 'blob',
        },
    );
