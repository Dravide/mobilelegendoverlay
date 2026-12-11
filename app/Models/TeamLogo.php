<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TeamLogo extends Model
{
    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'slug',
        'name',
        'logo_path',
    ];
}
