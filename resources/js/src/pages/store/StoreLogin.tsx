import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import { useSettings } from "../../context/SettingsContext";
import { useStoreAuth } from "../../hooks/useStoreAuth";
import { useAuthText } from "../../i18n/authText";
import { loginOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";

/** دخول أصحاب المتاجر والموظفين (باريستا / مدير / مسؤول منيو ...) */
export default function StoreLogin() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading, error, fieldErrors, reset } = useStoreAuth();

    const [id, setId] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [clientError, setClientError] = useState("");

    const from = (location.state as { from?: string } | null)?.from ?? AUTH_ROUTES.storeDashboard;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (!loginOk(id)) return setClientError(a("errLoginId"));
        if (password.length < 6) return setClientError(t("errPassword"));
        setClientError("");

        const user = await login(id.trim(), password, remember);
        if (user) navigate(from, { replace: true });
    };

    return (
        <AuthLayout
            heroTitle={a("storeLoginHeroTitle")}
            heroSub={a("storeLoginHeroSub")}
            title={a("storeLoginTitle")}
            submitLabel={loading ? t("entering") : t("enter")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            tabs={{ active: "store", kind: "login" }}
            footer={
                <>
                    {a("noStoreAccount")}{" "}
                    <Link to={AUTH_ROUTES.storeRegister} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {a("registerStoreNow")}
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

            <div className="ln" style={{ marginTop: 8, alignItems: "center" }}>
                <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
                    <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                    />
                    {a("remember")}
                </label>
                <Link to={ROUTES.forgot} style={{ color: "var(--b5)", fontWeight: 600, fontSize: 13 }}>
                    {t("forgot")}
                </Link>
            </div>
        </AuthLayout>
    );
}
