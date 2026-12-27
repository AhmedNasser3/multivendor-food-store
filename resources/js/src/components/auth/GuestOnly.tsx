import { useContext, useRef, useState, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { OverlayContext } from "./overlay";
import { useAuth } from "../../context/AuthContext";
import { useSettings } from "../../context/SettingsContext";
import { AUTH_ROUTES } from "../../routes.auth";
import type { AuthUser, Portal } from "../../types/auth";

const canAccess = (portal: Portal, user: AuthUser) =>
    portal === "customer" ||
    (portal === "store" && user.stores.length > 0) ||
    (portal === "admin" && user.is_admin);

const Sheet = ({
    children,
    onClose,
}: {
    children: ReactNode;
    onClose: () => void;
}) => (
    <div
        id="ov"
        className="on"
        onClick={(e) => e.target === e.currentTarget && onClose()}
    >
        <div id="sh">
            <div className="pad">{children}</div>
        </div>
    </div>
);

export default function GuestOnly({
    portal,
    children,
}: {
    portal: Portal;
    children: ReactNode;
}) {
    const { user, loading, logout } = useAuth();
    const overlay = useContext(OverlayContext);
    const location = useLocation();
    const navigate = useNavigate();
    const { tx } = useSettings();
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const wasLoggedIn = useRef<boolean | undefined>(undefined);
    const back = overlay?.back ?? "/";
    const current = overlay?.outer?.user ?? user;

    // سكيلتون لحد ما الجلسة تتأكد
    if (loading)
        return (
            <Sheet onClose={() => navigate(back)}>
                {[90, 40, 52, 52, 52].map((h, i) => (
                    <div
                        key={i}
                        className="art sk"
                        style={{ height: h, marginTop: 14 }}
                    />
                ))}
            </Sheet>
        );

    if (!current) {
        wasLoggedIn.current = false;
        return <>{children}</>;
    }
    if (wasLoggedIn.current === undefined) wasLoggedIn.current = true;

    const isRegister = location.pathname.includes("register");
    const allowed = canAccess(portal, current);
    // لسه داخل حالاً، أو فاتح صفحة دخول وهو داخل وليه صلاحية: نحوّله
    if (!wasLoggedIn.current || (!isRegister && allowed)) {
        const from = (location.state as { from?: string } | null)?.from;
        const home =
            portal === "store" && current.stores.length
                ? AUTH_ROUTES.storeDashboard
                : portal === "admin" && current.is_admin
                  ? AUTH_ROUTES.adminDashboard
                  : back;
        return <Navigate to={from && allowed ? from : home} replace />;
    }

    const signOut = async () => {
        setBusy(true);
        setFailed(false);
        try {
            if (overlay?.outer?.user)
                await overlay.outer.logout(overlay.outer.portal);
            if (user) await logout(portal);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet onClose={() => navigate(back)}>
            <div className="center" style={{ paddingTop: 24 }}>
                <h2>
                    {tx({
                        ar: "إنت مسجّل دخول بالفعل",
                        en: "You are already signed in",
                    })}
                </h2>
                <p style={{ margin: "10px 0", lineHeight: 1.8 }}>
                    {tx({
                        ar: `لازم تسجّل خروجك من حساب ${current.name} الأول، وبعدها تقدر تكمّل.`,
                        en: `Sign out of ${current.name} first, then you can continue.`,
                    })}
                </p>
                {failed && (
                    <p role="alert" style={{ color: "var(--red)" }}>
                        {tx({
                            ar: "تعذر تسجيل الخروج، حاول تاني",
                            en: "Sign out failed, try again",
                        })}
                    </p>
                )}
                <button
                    type="button"
                    className="btn cta"
                    onClick={signOut}
                    disabled={busy}
                >
                    {tx({
                        ar: "تسجيل الخروج والمتابعة",
                        en: "Sign out and continue",
                    })}
                </button>
                <button
                    type="button"
                    className="opt cta"
                    onClick={() => navigate(back)}
                >
                    {tx({ ar: "إلغاء", en: "Cancel" })}
                </button>
            </div>
        </Sheet>
    );
}
