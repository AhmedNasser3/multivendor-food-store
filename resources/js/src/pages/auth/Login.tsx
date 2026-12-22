import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import { useSettings } from "../../context/SettingsContext";
import { useCustomerAuth } from "../../hooks/useCustomerAuth";
import { useAuthText } from "../../i18n/authText";
import { phoneOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";

/** دخول العميل (بالجوال) */
export default function Login() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading, error, fieldErrors, reset } = useCustomerAuth();

    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [clientError, setClientError] = useState("");

    const from = (location.state as { from?: string } | null)?.from ?? AUTH_ROUTES.customerHome;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (!phoneOk(phone)) return setClientError(t("errPhone"));
        if (password.length < 6) return setClientError(t("errPassword"));
        setClientError("");

        const user = await login(phone, password, remember);
        if (user) navigate(from, { replace: true });
    };

    return (
        <AuthLayout
            heroTitle={t("loginHeroTitle")}
            heroSub={t("loginHeroSub")}
            title={t("loginTitle")}
            submitLabel={loading ? t("entering") : t("enter")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            tabs={{ active: "customer", kind: "login" }}
            footer={
                <>
                    {t("noAccount")}{" "}
                    <Link to={ROUTES.register} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {t("signUpNow")}
                    </Link>
                </>
            }
        >
            <Field
                label={t("phone")}
                type="tel"
                inputMode="numeric"
                dir="ltr"
                placeholder="05xxxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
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
