<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StoreAdmin
{
    public static function store(int $id): object
    {
        $store = DB::table('stores')->where('id', $id)->whereNull('deleted_at')->first();
        abort_if(! $store, 404, 'المتجر غير موجود');

        return $store;
    }

    public static function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }

    public static function url(?string $path): ?string
    {
        if (! $path) return null;

        return str_starts_with($path, 'http') ? $path : Storage::disk('public')->url($path);
    }

    /** يحفظ صورة جاية base64 (data URL) ويرجع المسار */
    public static function image(string $data, int $storeId, string $field): string
    {
        $bytes = preg_match('#^data:image/[a-z+.-]+;base64,#i', $data)
            ? base64_decode(substr($data, strpos($data, ',') + 1), true) : false;
        $info = $bytes ? @getimagesizefromstring($bytes) : false;
        $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$info['mime'] ?? ''] ?? null;

        if (! $ext || strlen($bytes) > 3 * 1024 * 1024) {
            self::fail($field, 'ارفع صورة JPG أو PNG أو WEBP أقل من 3 ميجا');
        }

        $path = "stores/{$storeId}/" . Str::random(32) . ".{$ext}";
        Storage::disk('public')->put($path, $bytes);

        return $path;
    }

    public static function log(int $storeId, string $action, string $table, $id): void
    {
        DB::table('activity_logs')->insert([
            'actor_id' => auth()->id(), 'store_id' => $storeId, 'action' => "admin.{$action}",
            'subject_type' => $table, 'subject_id' => $id, 'ip_address' => request()->ip(),
        ]);
    }
}
