<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reflection extends Model
{
    protected $fillable = ['user_id', 'kind', 'year', 'period', 'answers'];

    protected function casts(): array
    {
        return ['answers' => 'array', 'year' => 'integer', 'period' => 'integer'];
    }
}
