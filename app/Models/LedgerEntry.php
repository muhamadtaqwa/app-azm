<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LedgerEntry extends Model
{
    protected $fillable = ['user_id', 'date', 'kind', 'category', 'amount', 'detail', 'note'];

    protected function casts(): array
    {
        return ['date' => 'date:Y-m-d', 'amount' => 'integer'];
    }
}
