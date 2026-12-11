<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudioMatchRequest extends FormRequest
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
            'label' => ['required', 'string', 'max:120'],
            'series_format' => ['required', 'string', Rule::in(['BO1', 'BO3', 'BO5', 'BO7'])],
            'blue_team_id' => ['required', 'integer', 'exists:teams,id'],
            'red_team_id' => ['required', 'integer', 'different:blue_team_id', 'exists:teams,id'],
        ];
    }
}
