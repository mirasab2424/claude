<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InterestSession extends Model
{
    protected $fillable = ['interest_id', 'date', 'minutes'];

    protected function casts(): array
    {
        return ['date' => 'date', 'minutes' => 'integer'];
    }

    public function interest(): BelongsTo
    {
        return $this->belongsTo(Interest::class);
    }

    /** 45 мин, 1,5 ч */
    public static function time(int $minutes): string
    {
        return $minutes < 60 ? $minutes.' мин' : str_replace('.', ',', (string) round($minutes / 60, 1)).' ч';
    }
}
