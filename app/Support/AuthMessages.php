<?php

namespace App\Support;

/** رسائل عربي/إنجليزي مستقلة عن ملفات lang، حسب هيدر Accept-Language. */
class AuthMessages
{
    private const MAP = [
        'failed'           => ['ar' => 'بيانات الدخول غير صحيحة.', 'en' => 'These credentials do not match our records.'],
        'throttle'         => ['ar' => 'محاولات كتير. جرّب تاني بعد :seconds ثانية.', 'en' => 'Too many attempts. Try again in :seconds seconds.'],
        'inactive'         => ['ar' => 'الحساب ده موقوف. تواصل مع الدعم.', 'en' => 'This account is disabled. Contact support.'],
        'portal_store'     => ['ar' => 'الحساب ده مش مرتبط بأي متجر. سجّل متجرك الأول.', 'en' => 'This account is not linked to any store. Register a store first.'],
        'portal_admin'     => ['ar' => 'الحساب ده ملوش صلاحية دخول لوحة المنصة.', 'en' => 'This account has no platform access.'],
        'forbidden'        => ['ar' => 'مش مسموحلك بالعملية دي.', 'en' => 'You are not allowed to do this.'],
        'unauthenticated'  => ['ar' => 'لازم تسجل دخول الأول.', 'en' => 'Please sign in first.'],
        'admin_reg_off'    => ['ar' => 'تسجيل أدمن جديد مقفول حاليًا.', 'en' => 'Admin registration is currently closed.'],
        'bad_key'          => ['ar' => 'مفتاح التسجيل غير صحيح.', 'en' => 'Invalid registration key.'],
        'roles_missing'    => ['ar' => 'الأدوار مش متسجلة. شغّل RolesAndPermissionsSeeder.', 'en' => 'Roles are not seeded. Run RolesAndPermissionsSeeder.'],
        'phone_format'     => ['ar' => 'رقم الجوال لازم يكون بصيغة 05xxxxxxxx.', 'en' => 'Phone must look like 05xxxxxxxx.'],
        'phone_unique'     => ['ar' => 'رقم الجوال ده مسجل قبل كده.', 'en' => 'This phone number is already registered.'],
        'email_unique'     => ['ar' => 'البريد ده مسجل قبل كده.', 'en' => 'This email is already registered.'],
        'password_confirm' => ['ar' => 'تأكيد كلمة المرور غير مطابق.', 'en' => 'Password confirmation does not match.'],
        'terms'            => ['ar' => 'لازم توافق على الشروط والأحكام.', 'en' => 'You must accept the terms.'],
    ];

    public static function get(string $key, array $replace = []): string
    {
        $lang = app()->getLocale() === 'en' ? 'en' : 'ar';
        $text = self::MAP[$key][$lang] ?? $key;

        foreach ($replace as $k => $v) {
            $text = str_replace(':' . $k, (string) $v, $text);
        }

        return $text;
    }
}
