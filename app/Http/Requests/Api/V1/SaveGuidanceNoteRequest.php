<?php

namespace App\Http\Requests\Api\V1;

use App\Http\Resources\Api\V1\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

#[FailOnUnknownFields]
class SaveGuidanceNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'discussion_summary' => ['required', 'string', 'max:20000'],
            'next_action_plan' => ['required', 'string', 'max:20000'],
            'action' => ['required', Rule::in(['draft', 'submit'])],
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
