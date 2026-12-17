<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\DocumentReviewStatus;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class ReviewGuidanceDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::in([
                DocumentReviewStatus::UnderReview->value,
                DocumentReviewStatus::RevisionNeeded->value,
                DocumentReviewStatus::Approved->value,
            ])],
            'reviewer_note' => ['nullable', 'string', 'max:5000'],
            'annotated_file' => ['nullable', 'file', 'max:15360'],
        ];
    }

    protected function failedValidation(Validator $validator): never
    {
        throw new HttpResponseException(ApiResponse::error(
            'VALIDATION_FAILED',
            'The submitted data is invalid.',
            422,
            $validator->errors()->toArray(),
        ));
    }
}
