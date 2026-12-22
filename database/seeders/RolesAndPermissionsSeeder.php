<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        // ---------- الصلاحيات ----------
        $permissions = [
            // المنصة
            ['platform.stores.manage', 'إدارة المتاجر',     'platform', 'stores'],
            ['platform.users.manage',  'إدارة المستخدمين',  'platform', 'users'],
            ['platform.admins.manage', 'إدارة المشرفين',    'platform', 'admins'],
            // المتجر
            ['store.manage',        'إدارة بيانات المتجر', 'store', 'store'],
            ['store.menu.manage',   'إدارة المنيو',        'store', 'menu'],
            ['store.orders.manage', 'إدارة الطلبات',       'store', 'orders'],
            ['store.staff.manage',  'إدارة الموظفين',      'store', 'staff'],
            ['store.reports.view',  'عرض التقارير',        'store', 'reports'],
        ];

        foreach ($permissions as [$slug, $name, $scope, $group]) {
            Permission::updateOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'scope' => $scope, 'group' => $group],
            );
        }

        // ---------- الأدوار ----------
        $roles = [
            // slug => [الاسم، النطاق، الوصف، الصلاحيات]
            'super_admin' => [
                'سوبر أدمن', Role::SCOPE_PLATFORM, 'صاحب المنصة، كل الصلاحيات',
                ['platform.stores.manage', 'platform.users.manage', 'platform.admins.manage'],
            ],
            'admin' => [
                'مدير المنصة', Role::SCOPE_PLATFORM, 'يراجع المتاجر ويديرها',
                ['platform.stores.manage', 'platform.users.manage'],
            ],
            'store_owner' => [
                'مالك المتجر', Role::SCOPE_STORE, 'كل صلاحيات المتجر',
                ['store.manage', 'store.menu.manage', 'store.orders.manage', 'store.staff.manage', 'store.reports.view'],
            ],
            'store_manager' => [
                'مدير المتجر', Role::SCOPE_STORE, 'يدير المنيو والطلبات والموظفين',
                ['store.menu.manage', 'store.orders.manage', 'store.staff.manage', 'store.reports.view'],
            ],
            'store_staff' => [
                'موظف', Role::SCOPE_STORE, 'يستقبل الطلبات ويجهزها',
                ['store.orders.manage'],
            ],
        ];

        foreach ($roles as $slug => [$name, $scope, $description, $perms]) {
            $role = Role::updateOrCreate(
                ['slug' => $slug, 'scope' => $scope],
                ['name' => $name, 'description' => $description, 'is_system' => true],
            );

            $role->permissions()->sync(
                Permission::whereIn('slug', $perms)->pluck('id')->all()
            );
        }
    }
}
