<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMlbbMatchResultRequest extends FormRequest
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
            'game_number' => ['required', 'integer', 'min:1', 'max:7'],
            'match_id' => ['required', 'string', 'max:500'],
        ];
    }
}
