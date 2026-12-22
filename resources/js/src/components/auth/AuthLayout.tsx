import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import Header from "../Header";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import { useAuthText } from "../../i18n/authText";

type Tab = "customer" | "store";

interface Props {
    heroTitle: string;
    heroSub: string;
    title: string;
    submitLabel: string;
    loading: boolean;
    onSubmit: (e: FormEvent) => void;
    /** رسالة خطأ عامة (مش خاصة بحقل) */
    error?: string;
    /** بيعرض تابات عميل/متجر. اتركه فاضي لصفحات الأدمن */
    tabs?: { active: Tab; kind: "login" | "register" };
    /** عرض أضيق/أوسع للفورم */
    maxWidth?: number;
    children: ReactNode;
    footer?: ReactNode;
}

/** الهيكل المشترك لكل صفحات الدخول والتسجيل (نفس شكل Login/Register الأصلي). */
export default function AuthLayout({
    heroTitle,
    heroSub,
    title,
    submitLabel,
    loading,
    onSubmit,
    error,
    tabs,
    maxWidth = 480,
    children,
    footer,
}: Props) {
    const a = useAuthText();

    const tabLink = (to: string, label: string, on: boolean) => (
        <Link
            to={to}
            aria-current={on ? "page" : undefined}
            style={{
                flex: 1,
                textAlign: "center",
                padding: "8px 0",
                fontWeight: 700,
                fontSize: 14,
                borderBottom: `2px solid ${on ? "var(--b5)" : "transparent"}`,
                color: on ? "var(--b5)" : "var(--mu)",
            }}
        >
            {label}
        </Link>
    );

    return (
        <>
            <Header showSearch={false} showCart={false} />

            <main className="w" style={{ maxWidth, paddingTop: 24 }}>
                <div className="hero" style={{ marginTop: 0 }}>
                    <div>
                        <h2>{heroTitle}</h2>
                        <p>{heroSub}</p>
                    </div>
                </div>

                {tabs && (
                    <nav style={{ display: "flex", marginTop: 14 }}>
                        {tabLink(
                            tabs.kind === "login" ? ROUTES.login : ROUTES.register,
                            a("portalCustomer"),
                            tabs.active === "customer",
                        )}
                        {tabLink(
                            tabs.kind === "login" ? AUTH_ROUTES.storeLogin : AUTH_ROUTES.storeRegister,
                            a("portalStore"),
                            tabs.active === "store",
                        )}
                    </nav>
                )}

                <form className="box" onSubmit={onSubmit} noValidate>
                    <h3>{title}</h3>

                    {children}

                    {error && (
                        <p role="alert" style={{ color: "#D62A18", marginTop: 8, fontSize: 13.5 }}>
                            {error}
                        </p>
                    )}

                    <button
                        className="btn w100"
                        style={{ marginTop: 14, opacity: loading ? 0.6 : 1 }}
                        disabled={loading}
                    >
                        {submitLabel}
                    </button>
                </form>

                {footer && (
                    <p style={{ textAlign: "center", marginTop: 16, color: "var(--mu)" }}>{footer}</p>
                )}
            </main>
        </>
    );
}
