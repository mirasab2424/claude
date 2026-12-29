<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InterestSession extends Model
{
    protected $fillable = ['interest_id', 'date', 'minutes'];

    protected function casts(): array
    {
        return ['date' => 'date', 'minutes' => 'integer'];
    }
}
