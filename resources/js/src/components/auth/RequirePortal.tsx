import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthText } from "../../i18n/authText";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import type { Portal } from "../../types/auth";

const LOGIN: Record<Portal, string> = {
    customer: ROUTES.login,
    store: AUTH_ROUTES.storeLogin,
    admin: AUTH_ROUTES.adminLogin,
};

/** حارس مسارات: بيمنع الدخول لو مش مسجّل أو الحساب ملوش حق دخول البوابة دي. */
export default function RequirePortal({
    portal,
    children,
}: {
    portal: Portal;
    children: ReactNode;
}) {
    const { user, loading } = useAuth();
    const location = useLocation();
    const a = useAuthText();

    if (loading) {
        return (
            <p style={{ textAlign: "center", marginTop: 80, color: "var(--mu)" }}>{a("checking")}</p>
        );
    }

    const allowed =
        !!user &&
        (portal === "customer" ||
            (portal === "store" && user.stores.length > 0) ||
            (portal === "admin" && user.is_admin));

    if (!allowed) {
        return <Navigate to={LOGIN[portal]} replace state={{ from: location.pathname }} />;
    }

    return <>{children}</>;
}
