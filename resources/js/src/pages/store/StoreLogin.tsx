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
import { useStoreAuth } from "../../hooks/useStoreAuth";
import { useAuthText } from "../../i18n/authText";
import { loginOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";

/** دخول أصحاب المتاجر والموظفين */
export default function StoreLogin() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading, error, fieldErrors, reset } = useStoreAuth();

    const [id, setId] = useState("");
    const [remember, setRemember] = useState(true);
    const [password, setPassword] = useState("");
    const [clientError, setClientError] = useState("");

    const from =
        (location.state as { from?: string } | null)?.from ??
        AUTH_ROUTES.storeDashboard;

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
                    <Link to={AUTH_ROUTES.storeRegister}>
                        {a("registerStoreNow")}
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
