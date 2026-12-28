<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Сколько свободного времени есть на неделю (week — понедельник). */
class WeekBudget extends Model
{
    protected $fillable = ['user_id', 'week', 'minutes'];

    protected function casts(): array
    {
        return ['week' => 'date', 'minutes' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
