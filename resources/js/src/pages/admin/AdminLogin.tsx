import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import { useSettings } from "../../context/SettingsContext";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import { useAuthText } from "../../i18n/authText";
import { loginOk } from "../../lib/validators";
import { AUTH_ROUTES } from "../../routes.auth";

/** دخول إدارة المنصة (سوبر أدمن / أدمن / دعم فني). مفيش تابات هنا عن قصد. */
export default function AdminLogin() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading, error, fieldErrors, reset } = useAdminAuth();

    const [id, setId] = useState("");
    const [password, setPassword] = useState("");
    const [clientError, setClientError] = useState("");

    const from = (location.state as { from?: string } | null)?.from ?? AUTH_ROUTES.adminDashboard;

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
                    <Link to={AUTH_ROUTES.adminRegister} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {a("adminRegisterLink")}
                    </Link>
                </>
            }
        >
            <Field
                label={a("loginId")}
                dir="ltr"
                placeholder={a("loginIdPh")}
                value={id}
                onChange={(e) => setId(e.target.value)}
                autoComplete="username"
                error={fieldErrors.login}
            />
            <PasswordField
                label={t("password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                error={fieldErrors.password}
                toggle
            />
        </AuthLayout>
    );
}
