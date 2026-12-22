<?php

namespace App\Http\Requests\Store;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStoreOperationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $money = ['nullable', 'numeric', 'min:0', 'max:100000'];
        $minutes = ['nullable', 'integer', 'min:1', 'max:600'];
        $rules = [
            'open' => ['required', 'boolean'],
            'hours' => ['required', 'array', 'size:7'],
            'exceptions' => ['present', 'array', 'max:60'],
            'exceptions.*.date' => ['required', 'date_format:Y-m-d', 'distinct'],
            'exceptions.*.note' => ['nullable', 'string', 'max:100'],
            'services.pickup.on' => ['required', 'boolean'],
            'services.pickup.eta' => $minutes,
            'services.dine.on' => ['required', 'boolean'],
            'services.delivery.on' => ['required', 'boolean'],
            'services.delivery.fee' => $money,
            'services.delivery.min' => $money,
            'services.delivery.free' => $money,
            'services.delivery.eta' => $minutes,
            'tables' => ['present', 'array', 'max:200'],
            'tables.*.id' => ['nullable', 'integer'],
            'tables.*.label' => ['required', 'string', 'max:30', 'distinct:ignore_case'],
            'tables.*.seats' => ['required', 'integer', 'min:1', 'max:100'],
            'tables.*.area' => ['nullable', 'string', 'max:50'],
            'tables.*.is_active' => ['required', 'boolean'],
        ];

        foreach (['hours.*', 'exceptions.*'] as $day) {
            $rules["$day.off"] = ['required', 'boolean'];
            $rules["$day.all"] = ['required', 'boolean'];
            $rules["$day.periods"] = ['present', 'array', 'max:2'];
            $rules["$day.periods.*.from"] = ['required', 'date_format:H:i'];
            $rules["$day.periods.*.to"] = ['required', 'date_format:H:i'];
        }

        return $rules;
    }

    public function after(): array
    {
        return [function ($validator) {
            if ($validator->errors()->isNotEmpty()) return;

            if (! collect($this->input('services'))->contains(fn ($s) => (bool) $s['on'])) {
                $validator->errors()->add('services', 'فعّل طريقة طلب واحدة على الأقل.');
            }

            foreach (['hours', 'exceptions'] as $group) {
                foreach ($this->input($group) as $i => $d) {
                    if ($d['off'] || $d['all']) continue;
                    $p = collect($d['periods'])->sortBy('from')->values();
                    $bad = $p->isEmpty()
                        || $p->contains(fn ($x) => $x['from'] === $x['to'])
                        // الفترة الأولى لازم تخلص قبل ما التانية تبدأ
                        || ($p->count() === 2 && ($p[0]['to'] < $p[0]['from'] || $p[0]['to'] > $p[1]['from']
                            || ($p[1]['to'] < $p[1]['from'] && $p[1]['to'] > $p[0]['from'])));
                    if ($bad) {
                        $validator->errors()->add("$group.$i", 'راجع مواعيد اليوم: فترة ناقصة أو متداخلة.');
                    }
                }
            }
        }];
    }
}
