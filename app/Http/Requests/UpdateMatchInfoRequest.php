<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMatchInfoRequest extends FormRequest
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
            'swap_sides' => ['sometimes', 'boolean'],
            'tournament_name' => ['sometimes', 'required', 'string', 'max:80'],
            'series_format' => ['sometimes', 'required', 'string', Rule::in(['BO1', 'BO3', 'BO5', 'BO7'])],
            'game_number' => ['sometimes', 'required', 'integer', 'min:1', 'max:7'],
            'active_scene' => ['sometimes', 'required', 'string', Rule::in(['draft', 'ingame'])],
            'blue_team_name' => ['sometimes', 'required', 'string', 'max:40'],
            'red_team_name' => ['sometimes', 'required', 'string', 'max:40'],
            'blue_coach_name' => ['sometimes', 'required', 'string', 'max:40'],
            'red_coach_name' => ['sometimes', 'required', 'string', 'max:40'],
            'blue_series_score' => ['sometimes', 'required', 'integer', 'min:0', 'max:4'],
            'red_series_score' => ['sometimes', 'required', 'integer', 'min:0', 'max:4'],
            'blue_players' => ['sometimes', 'required', 'array', 'size:5'],
            'blue_players.*' => ['required', 'string', 'max:40'],
            'red_players' => ['sometimes', 'required', 'array', 'size:5'],
            'red_players.*' => ['required', 'string', 'max:40'],
        ];
    }
}
