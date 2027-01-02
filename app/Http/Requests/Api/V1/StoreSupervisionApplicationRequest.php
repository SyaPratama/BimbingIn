<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\GuidanceType;
use App\Enums\SupervisionRole;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class StoreSupervisionApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'lecturer_id' => ['required', 'uuid'],
            'guidance_type' => ['required', Rule::enum(GuidanceType::class)],
            'role_type' => ['required', Rule::enum(SupervisionRole::class)],
            'thesis_title' => ['nullable', 'string', 'max:5000', 'required_without:reason'],
            'reason' => ['nullable', 'string', 'max:5000', 'required_without:thesis_title'],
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
