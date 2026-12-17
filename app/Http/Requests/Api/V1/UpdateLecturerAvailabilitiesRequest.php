<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\GuidanceMode;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class UpdateLecturerAvailabilitiesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'availabilities' => ['required', 'array', 'max:50'],
            'availabilities.*.id' => ['sometimes', 'uuid'],
            'availabilities.*.day_of_week' => ['required', 'integer', 'between:1,7'],
            'availabilities.*.start_time' => ['required', 'date_format:H:i'],
            'availabilities.*.end_time' => ['required', 'date_format:H:i', 'after:availabilities.*.start_time'],
            'availabilities.*.max_quota' => ['required', 'integer', 'min:1'],
            'availabilities.*.default_mode' => ['required', Rule::enum(GuidanceMode::class)],
            'availabilities.*.default_location' => ['nullable', 'string', 'max:255'],
            'availabilities.*.is_active' => ['sometimes', 'boolean'],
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
