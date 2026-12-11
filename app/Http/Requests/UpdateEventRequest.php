<?php

namespace App\Http\Requests;

use App\Models\TournamentEvent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $rawSlug = trim((string) $this->input('slug', ''));
        $rawName = trim((string) $this->input('name', ''));
        $slug = Str::slug($rawSlug !== '' ? $rawSlug : $rawName);

        if ($slug !== '') {
            $this->merge(['slug' => $slug]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var TournamentEvent|null $event */
        $event = $this->route('event');

        return [
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:80', Rule::unique('events', 'slug')->ignore($event?->id)],
            'default_format' => ['required', 'string', Rule::in(['BO1', 'BO3', 'BO5', 'BO7'])],
            'sponsor_name' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', 'string', Rule::in(['active', 'archived'])],
            'event_logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'sponsor_logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
        ];
    }
}
