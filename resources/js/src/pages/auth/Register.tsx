import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import { AuthField, AuthPassword, ICONS } from "../../components/auth/AuthFields";
import { Check, FieldError } from "../../components/auth/RegisterParts";
import { useSettings } from "../../context/SettingsContext";
import { useCustomerAuth } from "../../hooks/useCustomerAuth";
import { emailOk, phoneOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import type { CustomerRegisterPayload } from "../../types/auth";

export default function Register() {
    const { t } = useSettings();
    const navigate = useNavigate();
    const { register, loading, error, fieldErrors, reset } = useCustomerAuth();
    const [form, setForm] = useState<CustomerRegisterPayload>({ name: "", phone: "", email: "", password: "", confirm: "", terms: false });
    const [clientError, setClientError] = useState("");
    const set = <K extends keyof CustomerRegisterPayload>(k: K, v: CustomerRegisterPayload[K]) => setForm((f) => ({ ...f, [k]: v }));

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
        <AuthLayout heroTitle={t("registerHeroTitle")} heroSub={t("registerHeroSub")} title={t("registerTitle")}
            submitLabel={loading ? t("creating") : t("createAccount")} loading={loading} onSubmit={submit}
            error={clientError || error} tabs={{ active: "customer", kind: "register" }}
            footer={<>{t("haveAccount")} <Link to={ROUTES.login}>{t("signIn")}</Link></>}>
            <AuthField label={t("name")} icon={ICONS.user} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("fullName")} autoComplete="name" error={fieldErrors.name} />
            <AuthField label={t("phone")} icon={ICONS.phone} value={form.phone} onChange={(e) => set("phone", e.target.value)} type="tel" inputMode="numeric" dir="ltr" placeholder="05xxxxxxxx" autoComplete="tel" error={fieldErrors.phone} />
            <AuthField label={t("emailOpt")} icon={ICONS.user} value={form.email} onChange={(e) => set("email", e.target.value)} type="email" dir="ltr" placeholder="name@example.com" autoComplete="email" error={fieldErrors.email} />
            <AuthPassword label={t("password")} value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" error={fieldErrors.password} />
            <AuthPassword label={t("confirmPassword")} value={form.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" />
            <Check checked={form.terms} onChange={(v) => set("terms", v)}>
                {t("agreeTo")} <Link className="au-link" to={ROUTES.terms}>{t("terms")}</Link>
            </Check>
            <FieldError text={fieldErrors.terms} />
        </AuthLayout>
    );
}
