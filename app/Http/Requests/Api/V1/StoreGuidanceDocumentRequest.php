<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\DocumentStage;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class StoreGuidanceDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'supervision_id' => ['required', 'uuid'],
            'stage' => ['required', Rule::enum(DocumentStage::class)],
            'title' => ['required', 'string', 'max:255'],
            'uploader_note' => ['nullable', 'string', 'max:5000'],
            'file' => ['required', 'file', 'mimes:pdf,docx', 'max:25600'],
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
