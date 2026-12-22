import { Navigate, Route } from "react-router-dom";
import AdminLayout from "./layout/AdminLayout";
import AdminPlaceholder from "./pages/AdminPlaceholder";
import CategoriesPage from "./pages/CategoriesPage";
import StoresPage from "./pages/StoresPage";
import CustomersPage from "./pages/CustomersPage";
import UsersRolesPage from "./pages/UsersRolesPage";

const ph = (title: string, subtitle?: string) => (
    <AdminPlaceholder title={title} subtitle={subtitle} />
);

export const adminPanelRoutes = (
    <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="categories" replace />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="stores" element={<StoresPage />} />
        <Route path="users" element={<CustomersPage />} />
        <Route path="team" element={<UsersRolesPage />} />
        <Route path="dashboard" element={ph("الرئيسية")} />
        <Route path="orders" element={ph("الطلبات")} />
        <Route path="promos" element={ph("الكوبونات والعروض")} />
        <Route path="reviews" element={ph("التقييمات")} />
        <Route path="support" element={ph("الدعم الفني")} />
        <Route path="reports" element={ph("التقارير")} />
        <Route path="plans" element={ph("الباقات والعمولات")} />
        <Route path="settings" element={ph("إعدادات المنصة")} />
        <Route path="activity-log" element={ph("سجل النشاط")} />
        <Route path="backup" element={ph("النسخ والبيانات")} />
        <Route path="*" element={<Navigate to="categories" replace />} />
    </Route>
);
