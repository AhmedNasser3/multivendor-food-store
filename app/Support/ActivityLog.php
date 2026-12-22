<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class ActivityLog
{
    public static function record(?int $actorId, string $action, ?Model $subject = null, ?int $storeId = null, array $properties = []): void
    {
        DB::table('activity_logs')->insert([
            'actor_id'     => $actorId,
            'store_id'     => $storeId,
            'action'       => $action,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id'   => $subject?->getKey(),
            'properties'   => $properties ? json_encode($properties, JSON_UNESCAPED_UNICODE) : null,
            'ip_address'   => request()?->ip(),
            'created_at'   => now(),
        ]);
    }
}
