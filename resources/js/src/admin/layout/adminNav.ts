/** كل مسارات لوحة الأدمن تحت هذا الـ prefix. */
export const ADMIN_BASE = '/admin';

/** id الصفحة (زي ملف الـ HTML) → آخر جزء من المسار */
export const ADMIN_PATHS: Record<string, string> = {
  dash: 'dashboard',
  stores: 'stores',
  orders: 'orders',
  users: 'users',
  cats: 'categories',
  promos: 'promos',
  reviews: 'reviews',
  support: 'support',
  reports: 'reports',
  plans: 'plans',
  team: 'team',
  config: 'settings',
  log: 'activity-log',
  backup: 'backup',
};

export const adminPath = (id: string) => `${ADMIN_BASE}/${ADMIN_PATHS[id] ?? ADMIN_PATHS.dash}`;

/** يرجّع id الصفحة من المسار الحالي */
export const idFromPath = (pathname: string) =>
  Object.keys(ADMIN_PATHS).find((id) => pathname === adminPath(id) || pathname.startsWith(adminPath(id) + '/'));
