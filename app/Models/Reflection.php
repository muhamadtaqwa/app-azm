<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reflection extends Model
{
    protected $fillable = ['user_id', 'kind', 'period', 'answers'];

    protected function casts(): array
    {
        return ['answers' => 'array', 'period' => 'integer'];
    }
}
