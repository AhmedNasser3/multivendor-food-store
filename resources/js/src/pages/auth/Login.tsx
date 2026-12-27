import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import {
    AuthField,
    AuthPassword,
    ICONS,
    RememberRow,
} from "../../components/auth/AuthFields";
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
    const [remember, setRemember] = useState(true);
    const [password, setPassword] = useState("");
    const [clientError, setClientError] = useState("");

    const from =
        (location.state as { from?: string } | null)?.from ??
        AUTH_ROUTES.customerHome;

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
                    <Link to={ROUTES.register}>{t("signUpNow")}</Link>
                </>
            }
        >
            <AuthField
                label={t("phone")}
                icon={ICONS.phone}
                type="tel"
                inputMode="numeric"
                dir="ltr"
                placeholder="05xxxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                error={fieldErrors.login}
            />
            <AuthPassword
                label={t("password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                error={fieldErrors.password}
            />
            <RememberRow
                label={a("remember")}
                checked={remember}
                onChange={setRemember}
                forgotTo={ROUTES.forgot}
                forgot={t("forgot")}
            />
        </AuthLayout>
    );
}
