import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";
import Field from "../../components/auth/Field";
import PasswordField from "../../components/auth/PasswordField";
import StoreTypePicker from "../../components/auth/StoreTypePicker";
import { useSettings } from "../../context/SettingsContext";
import { useStoreAuth } from "../../hooks/useStoreAuth";
import { useAuthText } from "../../i18n/authText";
import { emailOk, phoneOk } from "../../lib/validators";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import type { StoreRegisterPayload } from "../../types/auth";

const section = {
    marginTop: 18,
    marginBottom: 0,
    fontSize: 14,
    fontWeight: 700,
    color: "var(--b5)",
} as const;

/** تسجيل متجر جديد: بيعمل حساب المالك + المتجر (قيد المراجعة) مرة واحدة */
export default function StoreRegister() {
    const { t } = useSettings();
    const a = useAuthText();
    const navigate = useNavigate();
    const { register, loading, error, fieldErrors, reset } = useStoreAuth();

    const [form, setForm] = useState<StoreRegisterPayload>({
        owner_name: "",
        phone: "",
        email: "",
        password: "",
        confirm: "",
        store_name: "",
        store_type_id: null,
        store_phone: "",
        city: "",
        area: "",
        address_line: "",
        supports_delivery: false,
        terms: false,
    });
    const [clientError, setClientError] = useState("");

    const set = <K extends keyof StoreRegisterPayload>(k: K, v: StoreRegisterPayload[K]) =>
        setForm((f) => ({ ...f, [k]: v }));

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
        <AuthLayout
            heroTitle={a("storeRegHeroTitle")}
            heroSub={a("storeRegHeroSub")}
            title={a("storeRegTitle")}
            submitLabel={loading ? t("creating") : a("registerStore")}
            loading={loading}
            onSubmit={submit}
            error={clientError || error}
            tabs={{ active: "store", kind: "register" }}
            maxWidth={560}
            footer={
                <>
                    {a("haveStoreAccount")}{" "}
                    <Link to={AUTH_ROUTES.storeLogin} style={{ color: "var(--b5)", fontWeight: 700 }}>
                        {t("signIn")}
                    </Link>
                </>
            }
        >
            <h4 style={section}>{a("ownerSection")}</h4>

            <Field
                label={a("ownerName")}
                value={form.owner_name}
                onChange={(e) => set("owner_name", e.target.value)}
                autoComplete="name"
                error={fieldErrors.owner_name}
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
                label={a("email")}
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

            <h4 style={section}>{a("storeSection")}</h4>

            <Field
                label={a("storeName")}
                value={form.store_name}
                onChange={(e) => set("store_name", e.target.value)}
                error={fieldErrors.store_name}
            />
            <StoreTypePicker
                value={form.store_type_id}
                onChange={(id) => set("store_type_id", id)}
                error={fieldErrors.store_type_id}
            />
            <Field
                label={a("storePhone")}
                type="tel"
                inputMode="numeric"
                dir="ltr"
                placeholder="05xxxxxxxx"
                value={form.store_phone}
                onChange={(e) => set("store_phone", e.target.value)}
                error={fieldErrors.store_phone}
            />
            <Field
                label={a("city")}
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                error={fieldErrors.city}
            />
            <Field
                label={a("area")}
                value={form.area}
                onChange={(e) => set("area", e.target.value)}
                error={fieldErrors.area}
            />
            <Field
                label={a("address")}
                value={form.address_line}
                onChange={(e) => set("address_line", e.target.value)}
                error={fieldErrors.address_line}
            />

            <label
                style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13.5, marginTop: 12 }}
            >
                <input
                    type="checkbox"
                    checked={form.supports_delivery}
                    onChange={(e) => set("supports_delivery", e.target.checked)}
                />
                {a("supportsDelivery")}
            </label>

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
