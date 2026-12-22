/** مسارات البوابات الجديدة. مسارات العميل القديمة (login/register/forgot/terms) لسه في ROUTES. */
export const AUTH_ROUTES = {
    customerHome: "/",
    storeLogin: "/store/login",
    storeRegister: "/store/register",
    storeDashboard: "/store/dashboard",
    adminLogin: "/admin/login",
    adminRegister: "/admin/register",
    adminDashboard: "/admin/dashboard",
} as const;
