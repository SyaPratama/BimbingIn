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
class CreateGuidanceSessionRequest extends FormRequest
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
            'topic' => ['required', 'string', 'max:255'],
            'agenda_notes' => ['nullable', 'string', 'max:10000'],
            'scheduled_at' => ['required', 'date'],
            'duration_minutes' => ['required', 'integer', 'between:15,180'],
            'mode' => ['required', Rule::enum(GuidanceMode::class)],
            'location_or_url' => ['required', 'string', 'max:500'],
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
