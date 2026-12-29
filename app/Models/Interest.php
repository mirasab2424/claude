<?php

namespace App\Models;

use App\Enums\InterestStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Интерес из списка «Хочу всё». Всегда приватный. */
class Interest extends Model
{
    protected $fillable = ['user_id', 'name', 'next_step', 'trial_hours', 'status', 'sort_order'];

    protected $attributes = ['status' => 'waiting', 'trial_hours' => 10];

    protected function casts(): array
    {
        return ['status' => InterestStatus::class, 'trial_hours' => 'integer', 'sort_order' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(InterestSession::class);
    }

    public function spentMinutes(): int
    {
        return (int) $this->sessions->sum('minutes');
    }

    public function leftMinutes(): int
    {
        return max(0, $this->trial_hours * 60 - $this->spentMinutes());
    }

    /** Часы пробы потрачены — пора решать, что дальше. */
    public function isTrialOver(): bool
    {
        return $this->leftMinutes() === 0;
    }
}
