<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\VerificationStatus;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class BatchVerifyGuidanceNotesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'note_ids' => ['required', 'array', 'min:1', 'max:50'],
            'note_ids.*' => ['required', 'uuid', 'distinct'],
            'decision' => ['required', Rule::in([
                VerificationStatus::Verified->value,
                VerificationStatus::RevisionNeeded->value,
            ])],
            'lecturer_feedback' => ['required_if:decision,revision_needed', 'nullable', 'string', 'max:5000'],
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
