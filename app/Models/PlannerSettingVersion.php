<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlannerSettingVersion extends Model
{
    public $timestamps = false;

    protected $fillable = ['user_id', 'effective_on', 'settings'];

    protected $casts = ['settings' => 'array'];
}
