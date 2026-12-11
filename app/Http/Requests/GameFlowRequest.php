<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GameFlowRequest extends FormRequest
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
            'action' => ['required', 'string', Rule::in(['winner', 'next_game', 'new_series', 'set_victory_game'])],
            'side' => ['required_if:action,winner', 'string', Rule::in(['blue', 'red'])],
            'game_number' => ['nullable', 'integer', 'min:1', 'max:7'],
            'swap_sides' => ['sometimes', 'boolean'],
            'auto_next' => ['sometimes', 'boolean'],
        ];
    }
}
