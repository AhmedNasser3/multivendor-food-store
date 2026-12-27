import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import { AuthField, AuthPassword, ICONS } from "../../components/auth/AuthFields";
import { Check, FieldError, StorePicker } from "../../components/auth/RegisterParts";
import { useSettings } from "../../context/SettingsContext";
import { useStoreAuth } from "../../hooks/useStoreAuth";
import { useAuthText } from "../../i18n/authText";
import { emailOk, phoneOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import type { StoreRegisterPayload } from "../../types/auth";

export default function StoreRegister() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const { register, loading, error, fieldErrors, reset } = useStoreAuth();
    const [form, setForm] = useState<StoreRegisterPayload>({ owner_name: "", phone: "", email: "", password: "", confirm: "", store_name: "", store_type_id: null, store_phone: "", city: "", area: "", address_line: "", supports_delivery: false, terms: false });
    const [clientError, setClientError] = useState("");
    const set = <K extends keyof StoreRegisterPayload>(k: K, v: StoreRegisterPayload[K]) => setForm((f) => ({ ...f, [k]: v }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        reset();
        if (form.owner_name.trim().length < 2) return setClientError(t("errName"));
        if (!phoneOk(form.phone)) return setClientError(t("errPhone"));
        if (!emailOk(form.email)) return setClientError(a("errEmailReq"));
        if (form.password.length < 8) return setClientError(a("errPassword8"));
        if (form.password !== form.confirm) return setClientError(t("errMatch"));
        if (form.store_name.trim().length < 2) return setClientError(a("errStoreName"));
        if (!form.store_type_id) return setClientError(a("errStoreType"));
        if (form.store_phone && !phoneOk(form.store_phone)) return setClientError(t("errPhone"));
        if (!form.city.trim()) return setClientError(a("errCity"));
        if (!form.terms) return setClientError(t("errTerms"));
        setClientError("");
        const user = await register(form);
        if (user) navigate(AUTH_ROUTES.storeDashboard, { replace: true });
    };

    return (
        <AuthLayout heroTitle={a("storeRegHeroTitle")} heroSub={a("storeRegHeroSub")} title={a("storeRegTitle")} maxWidth={560}
            submitLabel={loading ? t("creating") : a("registerStore")} loading={loading} onSubmit={submit}
            error={clientError || error} tabs={{ active: "store", kind: "register" }}
            footer={<>{a("haveStoreAccount")} <Link to={AUTH_ROUTES.storeLogin}>{t("signIn")}</Link></>}>
            <h3 style={{ marginTop: 14, color: "var(--red)" }}>{a("ownerSection")}</h3>
            <AuthField label={a("ownerName")} icon={ICONS.user} value={form.owner_name} onChange={(e) => set("owner_name", e.target.value)} autoComplete="name" error={fieldErrors.owner_name} />
            <AuthField label={t("phone")} icon={ICONS.phone} value={form.phone} onChange={(e) => set("phone", e.target.value)} type="tel" inputMode="numeric" dir="ltr" placeholder="05xxxxxxxx" autoComplete="tel" error={fieldErrors.phone} />
            <AuthField label={a("email")} icon={ICONS.user} value={form.email} onChange={(e) => set("email", e.target.value)} type="email" dir="ltr" placeholder="name@example.com" autoComplete="email" error={fieldErrors.email} />
            <AuthPassword label={t("password")} value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" error={fieldErrors.password} />
            <AuthPassword label={t("confirmPassword")} value={form.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" />
            <h3 style={{ marginTop: 22, color: "var(--red)" }}>{a("storeSection")}</h3>
            <AuthField label={a("storeName")} icon={ICONS.user} value={form.store_name} onChange={(e) => set("store_name", e.target.value)} error={fieldErrors.store_name} />
            <StorePicker value={form.store_type_id} onChange={(id) => set("store_type_id", id)} error={fieldErrors.store_type_id} />
            <AuthField label={a("storePhone")} icon={ICONS.phone} value={form.store_phone} onChange={(e) => set("store_phone", e.target.value)} type="tel" inputMode="numeric" dir="ltr" placeholder="05xxxxxxxx" error={fieldErrors.store_phone} />
            <AuthField label={a("city")} icon={ICONS.user} value={form.city} onChange={(e) => set("city", e.target.value)} error={fieldErrors.city} />
            <AuthField label={a("area")} icon={ICONS.user} value={form.area} onChange={(e) => set("area", e.target.value)} error={fieldErrors.area} />
            <AuthField label={a("address")} icon={ICONS.user} value={form.address_line} onChange={(e) => set("address_line", e.target.value)} error={fieldErrors.address_line} />
            <Check checked={form.supports_delivery} onChange={(v) => set("supports_delivery", v)}>{a("supportsDelivery")}</Check>
            <Check checked={form.terms} onChange={(v) => set("terms", v)}>
                {t("agreeTo")} <Link className="au-link" to={ROUTES.terms}>{t("terms")}</Link>
            </Check>
            <FieldError text={fieldErrors.terms} />
        </AuthLayout>
    );
}
