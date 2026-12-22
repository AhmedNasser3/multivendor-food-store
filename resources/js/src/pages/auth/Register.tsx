import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import { useSettings } from "../../context/SettingsContext";
import { useCustomerAuth } from "../../hooks/useCustomerAuth";
import { emailOk, phoneOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import type { CustomerRegisterPayload } from "../../types/auth";

/** تسجيل عميل جديد */
export default function Register() {
    const { t } = useSettings();
    const navigate = useNavigate();
    const { register, loading, error, fieldErrors, reset } = useCustomerAuth();

    const [form, setForm] = useState<CustomerRegisterPayload>({
        name: "",
        phone: "",
        email: "",
        password: "",
        confirm: "",
        terms: false,
    });
    const [clientError, setClientError] = useState("");

    const set = <K extends keyof CustomerRegisterPayload>(k: K, v: CustomerRegisterPayload[K]) =>
        setForm((f) => ({ ...f, [k]: v }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (form.name.trim().length < 2) return setClientError(t("errName"));
        if (!phoneOk(form.phone)) return setClientError(t("errPhone"));
        if (form.email && !emailOk(form.email)) return setClientError(t("errEmail"));
        if (form.password.length < 6) return setClientError(t("errPassword"));
        if (form.password !== form.confirm) return setClientError(t("errMatch"));
        if (!form.terms) return setClientError(t("errTerms"));
        setClientError("");

        const user = await register(form);
        if (user) navigate(AUTH_ROUTES.customerHome, { replace: true });
    };

    return (
        <AuthLayout
            heroTitle={t("registerHeroTitle")}
            heroSub={t("registerHeroSub")}
            title={t("registerTitle")}
            submitLabel={loading ? t("creating") : t("createAccount")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            tabs={{ active: "customer", kind: "register" }}
            footer={
                <>
                    {t("haveAccount")}{" "}
                    <Link to={ROUTES.login} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {t("signIn")}
                    </Link>
                </>
            }
        >
            <Field
                label={t("name")}
                placeholder={t("fullName")}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                autoComplete="name"
                error={fieldErrors.name}
            />

            <Field
                label={t("phone")}
                type="tel"
                inputMode="numeric"
                dir="ltr"
                placeholder="05xxxxxxxx"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="tel"
                error={fieldErrors.phone}
            />

            <Field
                label={t("emailOpt")}
                type="email"
                dir="ltr"
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                error={fieldErrors.email}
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

            <label
                style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13.5, marginTop: 14 }}
            >
                <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(e) => set("terms", e.target.checked)}
                />
                <span>
                    {t("agreeTo")}{" "}
                    <Link to={ROUTES.terms} style={{ color: "var(--b5)", fontWeight: 600 }}>
                        {t("terms")}
                    </Link>
                </span>
            </label>
            {fieldErrors.terms && (
                <p role="alert" style={{ margin: "4px 0 0", fontSize: 12.5, color: "#D62A18" }}>
                    {fieldErrors.terms}
                </p>
            )}
        </AuthLayout>
    );
}
