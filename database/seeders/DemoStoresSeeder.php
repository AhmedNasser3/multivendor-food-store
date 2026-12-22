<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * بيانات تجريبية: 4 أماكن لكل قسم في store_types.
 * التشغيل: php artisan db:seed --class=DemoStoresSeeder
 * آمن تشغّله أكتر من مرة: المكان الموجود (slug بيبدأ بـ demo-) بيتساب زي ما هو.
 */
class DemoStoresSeeder extends Seeder
{
    private array $columns = [];
    private array $foreign = [];
    private int $serial = 0;

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('الـ Seeder ده للتجربة بس، مش للسيرفر الحقيقي.');

            return;
        }

        $catalog = $this->catalog();
        $added = 0;

        DB::transaction(function () use ($catalog, &$added) {
            foreach (DB::table('store_types')->orderBy('sort_order')->get() as $type) {
                if (! isset($catalog[$type->name_en])) {
                    $this->command?->warn("مفيش بيانات تجريبية لقسم: {$type->name_en}");
                    continue;
                }

                [$names, $menu] = $catalog[$type->name_en];

                foreach ($names as $i => $name) {
                    $slug = 'demo-' . Str::slug($type->name_en) . '-' . ($i + 1);
                    if (DB::table('stores')->where('slug', $slug)->exists()) {
                        continue;
                    }
                    $this->store($type->id, $slug, $name, $menu, $i);
                    $added++;
                }
            }
        });

        $this->command?->info("تمت إضافة {$added} مكان.");
    }

    private function store(int $typeId, string $slug, string $name, array $menu, int $i): void
    {
        $cities = [['الرياض', 'العليا'], ['جدة', 'الروضة'], ['الدمام', 'الشاطئ'], ['الخبر', 'العقربية']];
        [$city, $area] = $cities[$i % 4];
        $phone = '05' . str_pad((string) (50000000 + crc32($slug) % 9999999), 8, '0', STR_PAD_LEFT);

        $storeId = $this->insert('stores', [
            'store_type_id' => $typeId,
            'slug' => $slug,
            'name' => $name,
            'description' => "{$name} في {$city}، بيانات تجريبية.",
            'status' => 'active',
            'phone' => $phone,
            'whatsapp' => $phone,
            'email' => "{$slug}@example.com",
            'city' => $city,
            'area' => $area,
            'address_line' => "حي {$area}، شارع التجربة " . ($i + 1),
            'currency' => 'SAR',
            'timezone' => 'Asia/Riyadh',
            'rating_avg' => [4.8, 4.5, 4.2, 4.6][$i % 4],
            'rating_count' => 40 + $i * 35,
            'avg_prep_minutes' => 20 + $i * 5,
            'min_order_amount' => (20 + $i * 5) * 100,
            'delivery_fee' => (6 + $i * 2) * 100,
            'supports_delivery' => true,
            'supports_pickup' => true,
            'supports_dine_in' => $i % 2 === 0,
            'is_accepting_orders' => true,
        ]);

        // آخر مكان في كل قسم بيقفل الجمعة عشان تشوف حالة "مغلق"
        foreach (range(0, 6) as $day) {
            $this->insert('store_opening_hours', [
                'store_id' => $storeId,
                'day_of_week' => $day,
                'opens_at' => '08:00:00',
                'closes_at' => '03:00:00',
                'is_closed' => $i === 3 && $day === 5,
            ]);
        }

        $group = $this->insert('option_groups', [
            'store_id' => $storeId,
            'name' => 'إضافات',
            'is_required' => false,
            'min_select' => 0,
            'max_select' => 2,
        ]);
        foreach ([['تغليف هدية', 500], ['كيس إضافي', 100]] as $n => [$option, $price]) {
            $this->insert('options', [
                'option_group_id' => $group,
                'name' => $option,
                'price_delta' => $price,
                'is_available' => true,
                'sort_order' => $n,
            ]);
        }

        $offerProduct = null;
        $c = 0;
        foreach ($menu as $category => $items) {
            $categoryId = $this->insert('categories', [
                'store_id' => $storeId,
                'name' => $category,
                'slug' => "{$slug}-c{$c}",
                'is_active' => true,
                'sort_order' => $c,
            ]);

            $p = 0;
            foreach ($items as $item => $price) {
                $productId = $this->insert('products', [
                    'store_id' => $storeId,
                    'category_id' => $categoryId,
                    'slug' => "{$slug}-p{$c}-{$p}",
                    'name' => $item,
                    'description' => "{$item} من {$name}",
                    'base_price' => ($price + $i) * 100,
                    'is_available' => ! ($c === 1 && $p === 3), // صنف "غير متاح" للتجربة
                    'is_featured' => $p === 0,
                    'prep_minutes' => 10 + $p * 5,
                    'sort_order' => $p,
                ]);

                // أول صنف: أحجام
                if ($c === 0 && $p === 0) {
                    foreach ([['وسط', 0], ['كبير', 8]] as $n => [$size, $extra]) {
                        $this->insert('product_variants', [
                            'product_id' => $productId,
                            'name' => $size,
                            'price' => ($price + $i + $extra) * 100,
                            'is_available' => true,
                            'sort_order' => $n,
                        ]);
                    }
                }

                // تاني صنف: عليه العرض
                if ($c === 0 && $p === 1) {
                    $offerProduct = $productId;
                }

                if ($p === 0) {
                    $this->insert('product_option_group', [
                        'product_id' => $productId,
                        'option_group_id' => $group,
                        'sort_order' => 0,
                    ]);
                }
                $p++;
            }
            $c++;
        }

        // عرض لأول مكانين في كل قسم
        if ($i < 2 && $offerProduct) {
            $offer = $this->insert('offers', [
                'store_id' => $storeId,
                'name' => $i === 0 ? 'خصم 25%' : 'خصم 15%',
                'description' => 'عرض تجريبي لفترة محدودة',
                'discount_type' => 'percent',
                'value' => $i === 0 ? 25 : 15,
                'is_active' => true,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addDays(30),
            ]);
            $this->insert('offer_items', [
                'offer_id' => $offer,
                'product_id' => $offerProduct,
                'quantity' => 1,
            ]);
        }
    }

    /** بيدخّل الأعمدة الموجودة فعلاً بس، ويملا أي عمود إجباري ناقص. */
    private function insert(string $table, array $data): int
    {
        $columns = $this->columns[$table] ??= Schema::getColumns($table);
        $names = array_column($columns, 'name');
        $data += ['created_at' => now(), 'updated_at' => now()];
        $row = array_intersect_key($data, array_flip($names));
        $this->serial++;

        foreach ($columns as $col) {
            $name = $col['name'];
            if (array_key_exists($name, $row) || $col['nullable'] || $col['default'] !== null
                || $col['auto_increment'] || ! empty($col['generation'])) {
                continue;
            }
            $row[$name] = $this->guess($table, $col);
        }

        if (in_array('id', $names, true)) {
            return (int) DB::table($table)->insertGetId($row);
        }
        DB::table($table)->insert($row);

        return 0;
    }

    private function guess(string $table, array $col): mixed
    {
        $name = $col['name'];
        $type = strtolower($col['type_name']);

        if (str_ends_with($name, '_id')) {
            $keys = $this->foreign[$table] ??= Schema::getForeignKeys($table);
            $target = collect($keys)->first(fn ($k) => $k['columns'] === [$name]);
            $related = $target['foreign_table'] ?? Str::plural(Str::beforeLast($name, '_id'));
            if (in_array($name, ['owner_id', 'created_by'], true) && ! $target) {
                $related = 'users';
            }
            $id = Schema::hasTable($related) ? DB::table($related)->value('id') : null;
            if ($id === null) {
                throw new \RuntimeException("محتاج صف في جدول {$related} عشان {$table}.{$name}");
            }

            return $id;
        }

        if ($type === 'enum' && preg_match("/'([^']*)'/", $col['type'], $m)) {
            return $m[1];
        }

        return match (true) {
            str_contains($name, 'uuid') => (string) Str::uuid(),
            str_contains($type, 'int'), in_array($type, ['decimal', 'float', 'double', 'bool', 'boolean', 'numeric', 'real'], true) => 0,
            $type === 'date' => now()->toDateString(),
            $type === 'time' => '00:00:00',
            $type === 'year' => now()->year,
            str_contains($type, 'date'), str_contains($type, 'time') => now(),
            $type === 'json' => '[]',
            default => "demo{$this->serial}",
        };
    }

    /** [أسماء الأماكن، المنيو: قسم => [صنف => السعر بالريال]] */
    private function catalog(): array
    {
        return [
            'Restaurant' => [
                ['مطعم السفرة', 'مطعم دار الضيافة', 'مطعم ليالي نجد', 'مطعم المائدة'],
                [
                    'الأطباق الرئيسية' => ['كبسة دجاج' => 29, 'برياني لحم' => 45, 'مقلوبة' => 38, 'ستيك مشوي' => 75],
                    'المقبلات' => ['حمص' => 9, 'متبل' => 12, 'فتوش' => 16, 'ورق عنب' => 18],
                    'المشروبات' => ['عصير برتقال' => 12, 'لبن' => 5, 'ماء' => 2, 'ليمون بالنعناع' => 13],
                ],
            ],
            'Café' => [
                ['مقهى الهيل', 'قهوة الصباح', 'مقهى رواق', 'محمصة المزاج'],
                [
                    'القهوة' => ['لاتيه' => 19, 'كابتشينو' => 18, 'قهوة سعودية' => 16, 'كولد برو' => 21],
                    'الحلا' => ['تشيز كيك' => 26, 'كيك التمر' => 22, 'براوني' => 19, 'كوكيز' => 12],
                ],
            ],
            'Grills' => [
                ['مشويات الجمر', 'مشويات الديرة', 'ركن الكباب', 'مشويات الفحم'],
                [
                    'المشاوي' => ['كباب لحم' => 42, 'شيش طاووق' => 38, 'ريش غنم' => 85, 'مشكل مشاوي' => 120],
                    'الجانبية' => ['ثوم' => 4, 'خبز تنور' => 5, 'سلطة' => 12, 'بطاطس' => 10],
                ],
            ],
            'Mandi' => [
                ['مندي الأصالة', 'بيت المندي', 'مندي حضرموت', 'مندي الوليمة'],
                [
                    'المندي' => ['مندي دجاج' => 32, 'مندي لحم' => 65, 'مندي حاشي' => 85, 'مظبي دجاج' => 34],
                    'مع المندي' => ['شوربة' => 10, 'سحاوق' => 4, 'سلطة حارة' => 6, 'بنت الصحن' => 25],
                ],
            ],
            'Traditional food' => [
                ['مطبخ جدتي', 'طيبات البيت', 'القرية النجدية', 'سوق الأكلات الشعبية'],
                [
                    'أكلات شعبية' => ['جريش' => 28, 'قرصان' => 30, 'مطازيز' => 34, 'سليق' => 39],
                    'الحلا الشعبي' => ['حنيني' => 18, 'لقيمات' => 15, 'معصوب' => 17, 'عريكة' => 20],
                ],
            ],
            'Fast food' => [
                ['برجر الحارة', 'سريع ولذيذ', 'ركن الشاورما', 'بروست النخبة'],
                [
                    'الوجبات' => ['برجر لحم' => 24, 'شاورما عربي' => 18, 'بروست 4 قطع' => 22, 'زنجر' => 21],
                    'الإضافات' => ['بطاطس' => 8, 'بطاطس بالجبن' => 13, 'حلقات بصل' => 11, 'مشروب غازي' => 4],
                ],
            ],
            'Desserts' => [
                ['كنافة وأكثر', 'حلويات الشام', 'ركن الوافل', 'آيس كريم الثلج'],
                [
                    'الحلويات' => ['كنافة بالجبن' => 22, 'أم علي' => 16, 'بسبوسة' => 14, 'بقلاوة' => 30],
                    'بارد وساخن' => ['وافل نوتيلا' => 24, 'كريب' => 21, 'آيس كريم' => 10, 'رز بحليب' => 12],
                ],
            ],
            'Supermarket' => [
                ['أسواق الخير', 'ماركت الحي', 'تموينات الواحة', 'سوبر ماركت المدينة'],
                [
                    'أساسيات' => ['أرز 5 كجم' => 45, 'زيت 1.5 لتر' => 19, 'سكر 2 كجم' => 11, 'دقيق' => 9],
                    'ألبان ومشروبات' => ['حليب طازج' => 7, 'لبنة' => 12, 'كرتون ماء' => 14, 'عصير عائلي' => 10],
                ],
            ],
            'Pharmacy' => [
                ['صيدلية الشفاء', 'صيدلية العافية', 'صيدلية الحياة', 'صيدلية الرعاية'],
                [
                    'العناية الشخصية' => ['معجون أسنان' => 14, 'شامبو' => 27, 'واقي شمس' => 65, 'مرطب' => 39],
                    'مستلزمات' => ['كمامات' => 15, 'لاصق جروح' => 8, 'ميزان حرارة' => 35, 'معقم يدين' => 12],
                ],
            ],
            'Services' => [
                ['خدمات البيت', 'صنايعي سريع', 'فني الحي', 'خدماتي'],
                [
                    'صيانة' => ['زيارة سباك' => 80, 'زيارة كهربائي' => 80, 'صيانة مكيف' => 120, 'نجارة' => 100],
                    'تنظيف' => ['تنظيف شقة' => 200, 'غسيل كنب' => 150, 'غسيل سجاد' => 90, 'مكافحة حشرات' => 180],
                ],
            ],
        ];
    }
}
