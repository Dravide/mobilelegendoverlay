<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignHeroRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'hero_id' => ['required', 'integer', 'exists:heroes,id'],
            'team' => ['nullable', 'string', Rule::in(['blue', 'red'])],
            'slot_type' => ['nullable', 'string', Rule::in(['ban', 'pick'])],
            'slot_index' => ['nullable', 'integer', 'min:0', 'max:4'],
        ];
    }
}
