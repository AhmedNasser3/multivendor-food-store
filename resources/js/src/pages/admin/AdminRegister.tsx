import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import { useSettings } from "../../context/SettingsContext";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import { useAuthText } from "../../i18n/authText";
import { emailOk, phoneOk } from "../../lib/validators";
import { AUTH_ROUTES } from "../../routes.auth";
import type { AdminRegisterPayload } from "../../types/auth";

/** تسجيل أدمن: محتاج مفتاح من السيرفر. أول حساب = سوبر أدمن */
export default function AdminRegister() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const { register, loading, error, fieldErrors, reset } = useAdminAuth();

    const [form, setForm] = useState<AdminRegisterPayload>({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirm: "",
        registration_key: "",
    });
    const [clientError, setClientError] = useState("");

    const set = <K extends keyof AdminRegisterPayload>(k: K, v: AdminRegisterPayload[K]) =>
        setForm((f) => ({ ...f, [k]: v }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (form.name.trim().length < 2) return setClientError(t("errName"));
        if (!emailOk(form.email)) return setClientError(a("errEmailReq"));
        if (form.phone && !phoneOk(form.phone)) return setClientError(t("errPhone"));
        if (form.password.length < 10) return setClientError(a("errPassword10"));
        if (form.password !== form.confirm) return setClientError(t("errMatch"));
        if (!form.registration_key.trim()) return setClientError(a("errKey"));
        setClientError("");

        const user = await register(form);
        if (user) navigate(AUTH_ROUTES.adminDashboard, { replace: true });
    };

    return (
        <AuthLayout
            heroTitle={a("adminRegHeroTitle")}
            heroSub={a("adminRegHeroSub")}
            title={a("adminRegTitle")}
            submitLabel={loading ? t("creating") : a("registerAdmin")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            footer={
                <>
                    {a("haveAdminAccount")}{" "}
                    <Link to={AUTH_ROUTES.adminLogin} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {t("signIn")}
                    </Link>
                </>
            }
        >
            <Field
                label={t("name")}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                autoComplete="name"
                error={fieldErrors.name}
            />
            <Field
                label={a("email")}
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                error={fieldErrors.email}
            />
            <Field
                label={a("phoneOpt")}
                type="tel"
                inputMode="numeric"
                dir="ltr"
                placeholder="05xxxxxxxx"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
                error={fieldErrors.phone}
            />
            <PasswordField
                label={t("password")}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                autoComplete="new-password"
                error={fieldErrors.password}
            />
            <PasswordField
                label={t("confirmPassword")}
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                autoComplete="new-password"
            />
            <Field
                label={a("regKey")}
                type="password"
                dir="ltr"
                value={form.registration_key}
                onChange={(e) => set("registration_key", e.target.value)}
                autoComplete="off"
                hint={a("regKeyHint")}
                error={fieldErrors.registration_key}
            />
        </AuthLayout>
    );
}
