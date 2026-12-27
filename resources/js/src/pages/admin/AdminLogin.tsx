import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import {
    AuthField,
    AuthPassword,
    ICONS,
} from "../../components/auth/AuthFields";
import { useSettings } from "../../context/SettingsContext";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import { useAuthText } from "../../i18n/authText";
import { loginOk } from "../../lib/validators";
import { AUTH_ROUTES } from "../../routes.auth";

/** دخول إدارة المنصة. مفيش تابات هنا عن قصد. */
export default function AdminLogin() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading, error, fieldErrors, reset } = useAdminAuth();

    const [id, setId] = useState("");
    const [password, setPassword] = useState("");
    const [clientError, setClientError] = useState("");

    const from =
        (location.state as { from?: string } | null)?.from ??
        AUTH_ROUTES.adminDashboard;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (!loginOk(id)) return setClientError(a("errLoginId"));
        if (password.length < 6) return setClientError(t("errPassword"));
        setClientError("");

        const user = await login(id.trim(), password);
        if (user) navigate(from, { replace: true });
    };

    return (
        <AuthLayout
            heroTitle={a("adminLoginHeroTitle")}
            heroSub={a("adminLoginHeroSub")}
            title={a("adminLoginTitle")}
            submitLabel={loading ? t("entering") : t("enter")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            footer={
                <>
                    {a("adminNoAccount")}{" "}
                    <Link to={AUTH_ROUTES.adminRegister}>
                        {a("adminRegisterLink")}
                    </Link>
                </>
            }
        >
            <AuthField
                label={a("loginId")}
                icon={ICONS.user}
                dir="ltr"
                placeholder={a("loginIdPh")}
                value={id}
                onChange={(e) => setId(e.target.value)}
                autoComplete="username"
                error={fieldErrors.login}
            />
            <AuthPassword
                label={t("password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                error={fieldErrors.password}
            />
        </AuthLayout>
    );
}
