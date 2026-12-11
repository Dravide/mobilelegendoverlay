<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAnalysisRequest extends FormRequest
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
        $spells = [
            'flicker',
            'retribution',
            'revitalize',
            'purify',
            'vengeance',
            'sprint',
            'petrify',
            'flameshot',
            'execute',
            'inspire',
            'aegis',
            'arrival',
        ];
        $lanes = ['EXP', 'JGL', 'MID', 'ROAM', 'GOLD'];
        $metricKeys = ['early_mid', 'late_game', 'damage', 'survivability', 'control', 'push'];

        $rules = [
            'action' => ['required', 'string', Rule::in(['update', 'auto_calculate', 'reset'])],
        ];

        foreach (['blue', 'red'] as $side) {
            $rules[$side] = ['required_if:action,update', 'array'];
            $rules["{$side}.counter_index"] = ['required_if:action,update', 'numeric', 'between:-10,10'];
            $rules["{$side}.lineup_rating"] = ['required_if:action,update', 'numeric', 'between:0,10'];
            $rules["{$side}.draft_identity"] = ['required_if:action,update', 'string', 'max:60'];
            $rules["{$side}.total_used"] = ['required_if:action,update', 'string', 'max:20'];
            $rules["{$side}.winrate"] = ['required_if:action,update', 'string', 'max:20'];
            $rules["{$side}.spells"] = ['required_if:action,update', 'array', 'size:5'];
            $rules["{$side}.spells.*"] = ['required_if:action,update', 'string', Rule::in($spells)];
            $rules["{$side}.lanes"] = ['required_if:action,update', 'array', 'size:5'];
            $rules["{$side}.lanes.*"] = ['required_if:action,update', 'string', Rule::in($lanes)];
            $rules["{$side}.metrics"] = ['required_if:action,update', 'array'];

            foreach ($metricKeys as $metricKey) {
                $rules["{$side}.metrics.{$metricKey}"] = ['required_if:action,update', 'numeric', 'between:0,10'];
            }
        }

        return $rules;
    }
}
