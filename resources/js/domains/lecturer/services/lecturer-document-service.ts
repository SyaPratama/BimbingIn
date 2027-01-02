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
}: {
    documentId: string;
    decision: DocumentReviewDecision;
    reviewerNote?: string;
}): Promise<DocumentSummary> => {
    const formData = new FormData();
    formData.append('decision', decision);
    if (reviewerNote) {
        formData.append('reviewer_note', reviewerNote);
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

export const downloadLecturerDocument = (versionId: string) =>
    httpClient.get<Blob>(
        API_ENDPOINTS.DOCUMENTS.VERSION_DOWNLOAD.replace(
            ':versionId',
            versionId,
        ),
        { responseType: 'blob' },
    );
