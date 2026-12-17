<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionDecision;
use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class DecideGuidanceSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::enum(GuidanceSessionDecision::class)],
            'status_reason' => ['required_if:decision,rejected,rescheduled,no_show', 'nullable', 'string', 'max:1000'],
            'rescheduled_at' => ['required_if:decision,rescheduled', 'nullable', 'date'],
            'duration_minutes' => ['sometimes', 'integer', 'between:15,180'],
            'mode' => ['sometimes', Rule::enum(GuidanceMode::class)],
            'location_or_url' => ['sometimes', 'string', 'max:500'],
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
