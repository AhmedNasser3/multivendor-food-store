<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Http\Requests\Store\UpdateStoreProfileRequest;
use App\Models\Store;
use App\Models\StoreImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class StoreProfileController extends Controller
{
    private const FIELDS = ['phone', 'phone2', 'whatsapp', 'email', 'description', 'city', 'area', 'address_line'];
    private const MAX_GALLERY = 8;

    public function show(Request $request): JsonResponse
    {
        return $this->payload($this->store($request));
    }

    public function update(UpdateStoreProfileRequest $request): JsonResponse
    {
        $store = $this->store($request);
        $dir = "stores/{$store->id}";

        $removed = StoreImage::where('store_id', $store->id)
            ->whereIn('id', $request->input('remove_images', []))->get();
        $newFiles = $request->file('gallery', []);
        $total = StoreImage::where('store_id', $store->id)->count() - $removed->count() + count($newFiles);

        if ($total > self::MAX_GALLERY) {
            throw ValidationException::withMessages([
                'gallery' => app()->getLocale() === 'en' ? 'Up to 8 photos.' : 'أقصى عدد للصور ٨.',
            ]);
        }

        $data = $request->safe()->only(self::FIELDS);
        $trash = $removed->pluck('path')->all();

        if ($request->hasFile('logo')) {
            $trash[] = $store->logo_path;
            $data['logo_path'] = $request->file('logo')->store($dir, 'public');
        }

        if ($request->hasFile('cover')) {
            $trash[] = $store->cover_path;
            $data['cover_path'] = $request->file('cover')->store($dir, 'public');
        } elseif ($request->boolean('remove_cover')) {
            $trash[] = $store->cover_path;
            $data['cover_path'] = null;
        }

        DB::transaction(function () use ($store, $data, $removed, $newFiles, $dir) {
            $store->forceFill($data)->save();
            StoreImage::whereIn('id', $removed->pluck('id'))->delete();

            foreach ($newFiles as $file) {
                StoreImage::create(['store_id' => $store->id, 'path' => $file->store($dir, 'public')]);
            }
        });

        Storage::disk('public')->delete(array_filter($trash));

        return $this->payload($store->refresh());
    }

    private function store(Request $request): Store
    {
        // صاحب المتجر بس
        return Store::where('owner_id', $request->user()->id)->oldest('id')->firstOrFail();
    }

    private function payload(Store $store): JsonResponse
    {
        $url = fn (?string $path) => $path ? "/storage/{$path}" : null;

        return response()->json(['data' => [
            'id'       => $store->id,
            'name'     => $store->name,
            'status'   => $store->status,
            ...collect(self::FIELDS)->mapWithKeys(fn ($f) => [$f => $store->{$f} ?? ''])->all(),
            'logo_url' => $url($store->logo_path),
            'cover_url' => $url($store->cover_path),
            'gallery'  => StoreImage::where('store_id', $store->id)->oldest('id')->get()
                ->map(fn ($i) => ['id' => $i->id, 'url' => $url($i->path)]),
        ]]);
    }
}
