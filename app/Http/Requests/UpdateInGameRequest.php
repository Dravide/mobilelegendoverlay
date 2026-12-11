<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateInGameRequest extends FormRequest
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
            'action' => [
                'required',
                'string',
                Rule::in([
                    'stat_delta',
                    'set_gold',
                    'clock',
                    'roster_status',
                    'event_trigger',
                    'event_clear',
                ]),
            ],
            'side' => ['required_if:action,stat_delta,set_gold,roster_status', 'string', Rule::in(['blue', 'red'])],
            'stat' => ['required_if:action,stat_delta', 'string', Rule::in(['kills', 'gold', 'turrets', 'turtles', 'lords'])],
            'delta' => ['required_if:action,stat_delta', 'integer', 'min:-100000', 'max:100000'],
            'gold' => ['required_if:action,set_gold', 'integer', 'min:0', 'max:999999'],
            'clock_action' => ['required_if:action,clock', 'string', Rule::in(['start', 'pause', 'reset', 'plus_minute'])],
            'index' => ['required_if:action,roster_status', 'integer', 'min:0', 'max:4'],
            'field' => ['required_if:action,roster_status', 'string', Rule::in(['ult', 'ko'])],
            'value' => ['required_if:action,roster_status', 'boolean'],
            'team' => ['required_if:action,event_trigger', 'string', Rule::in(['blue', 'red'])],
            'title' => ['required_if:action,event_trigger', 'string', 'max:60'],
        ];
    }
}
