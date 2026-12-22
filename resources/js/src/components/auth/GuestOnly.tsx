import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthText } from "../../i18n/authText";
import { AUTH_ROUTES } from "../../routes.auth";
import type { AuthUser, Portal } from "../../types/auth";

/** هل المستخدم ليه حق يدخل البوابة دي؟ */
const canAccess = (portal: Portal, user: AuthUser): boolean =>
    portal === "customer" ||
    (portal === "store" && user.stores.length > 0) ||
    (portal === "admin" && user.is_admin);

/** الصفحة الرئيسية المناسبة للمستخدم حسب البوابة اللي كان بيحاول يفتحها */
const homeFor = (portal: Portal, user: AuthUser): string => {
    if (portal === "store" && user.stores.length > 0)
        return AUTH_ROUTES.storeDashboard;
    if (portal === "admin" && user.is_admin) return AUTH_ROUTES.adminDashboard;
    return AUTH_ROUTES.customerHome;
};

/**
 * عكس RequirePortal: صفحات الدخول والتسجيل مقفولة لو المستخدم مسجّل بالفعل.
 * لو جاي من صفحة محمية (location.state.from) وليه حق يدخلها بيرجع لها،
 * وإلا بيروح لصفحته الرئيسية.
 */
export default function GuestOnly({
    portal,
    children,
}: {
    portal: Portal;
    children: ReactNode;
}) {
    const { user, loading } = useAuth();
    const location = useLocation();
    const a = useAuthText();

    // نستنى فحص الجلسة عشان فورم الدخول ما يومضش لحظة قبل التحويل
    if (loading) {
        return (
            <p
                style={{
                    textAlign: "center",
                    marginTop: 80,
                    color: "var(--mu)",
                }}
            >
                {a("checking")}
            </p>
        );
    }

    if (user) {
        const from = (location.state as { from?: string } | null)?.from;
        const to =
            from && canAccess(portal, user) ? from : homeFor(portal, user);
        return <Navigate to={to} replace />;
    }

    return <>{children}</>;
}
