<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorshipEntry extends Model
{
    protected $fillable = ['user_id', 'date', 'night', 'duha', 'ratib', 'skip_ratib', 'pages', 'status', 'note'];

    protected function casts(): array
    {
        return ['date' => 'date:Y-m-d', 'night' => 'boolean', 'duha' => 'boolean', 'ratib' => 'boolean', 'skip_ratib' => 'boolean', 'pages' => 'integer'];
    }
}
