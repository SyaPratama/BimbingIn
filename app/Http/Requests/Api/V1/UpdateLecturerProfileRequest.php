<?php

namespace App\Http\Requests\Api\V1;

use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

#[FailOnUnknownFields]
class UpdateLecturerProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'expertise' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'supervision_quota' => ['sometimes', 'integer', 'between:1,10000'],
            'minimum_sessions' => ['sometimes', 'integer', 'between:1,100'],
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
