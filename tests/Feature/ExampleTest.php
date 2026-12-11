<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('the application redirects guests to login and renders panel when authenticated', function () {
    $this->get('/')->assertRedirect(route('login'));
    $this->get(route('login'))->assertStatus(200);

    $this->actingAs(User::factory()->create());
    $this->get('/')->assertStatus(200);
});
