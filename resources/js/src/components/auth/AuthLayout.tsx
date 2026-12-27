import { useContext, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { OverlayContext } from "./overlay";
import { Ico, ICONS } from "./AuthFields";
import { ROUTES } from "../../routes";
import { AUTH_ROUTES } from "../../routes.auth";
import { useAuthText } from "../../i18n/authText";

interface Props {
    heroTitle: string;
    heroSub: string;
    title: string;
    submitLabel: string;
    loading: boolean;
    onSubmit: (e: FormEvent) => void;
    error?: string;
    tabs?: { active: "customer" | "store"; kind: "login" | "register" };
    maxWidth?: number;
    children: ReactNode;
    footer?: ReactNode;
}

const CSS = `
.au{padding:20px 24px calc(28px + env(safe-area-inset-bottom))}
.au-ico{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.au-close{width:38px;height:38px;border-radius:50%;background:var(--soft);display:grid;place-items:center}
.au-hero{margin:14px 0 18px;padding:22px;border-radius:24px;background:var(--grad);color:#fff}
.au-hero h2{font-size:24px}.au-hero p{margin-top:4px;opacity:.9;line-height:1.7}
.au-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:99px;background:var(--soft);margin-bottom:18px}
.au-tabs a{text-align:center;padding:10px;border-radius:99px;font-weight:700;color:var(--mute);text-decoration:none}
.au-tabs a.on{background:var(--grad);color:#fff;box-shadow:0 4px 12px #e2330f40}
.au h3{font-size:18px;margin-bottom:4px}
.au-field{margin-top:14px}.au-field label{display:block;font-weight:700;font-size:13.5px;margin-bottom:6px}
.au-box{display:flex;align-items:center;gap:10px;height:52px;padding:0 16px;border-radius:16px;background:var(--soft);border:1.5px solid transparent;color:var(--mute);transition:border-color .2s,box-shadow .2s}
.au-box:focus-within{border-color:var(--red);box-shadow:0 0 0 4px #e2330f1f;color:var(--red)}
.au-box.bad{border-color:var(--red)}
.au .au-box input{flex:1;min-width:0;width:auto;margin:0;padding:0;height:100%;background:none;outline:0;color:var(--ink)}
.au-field small{display:block;margin-top:6px;color:var(--red);font-size:12.5px}
.au-eye{display:grid;place-items:center;width:32px;height:32px;border-radius:50%}
.au-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px;font-size:13.5px}
.au-check{display:flex;align-items:center;gap:8px;cursor:pointer;position:relative}
.au .au-check input{position:absolute;opacity:0;width:1px;height:1px;margin:0;padding:0}
.au-check span{width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);background:var(--soft);display:grid;place-items:center}
.au-check input:checked+span{background:var(--grad);border-color:transparent}
.au-check input:checked+span:after{content:"";width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;rotate:45deg;translate:0 -1px}
.au-check input:focus-visible+span{outline:3px solid #ff8a3d}
.au-link{color:var(--red);font-weight:700;text-decoration:none}
.au-error{display:flex;gap:8px;align-items:center;margin-top:14px;padding:12px 14px;border-radius:14px;background:#e2330f14;color:var(--red)}
.au .cta{margin-top:18px;height:52px;font-size:16px;box-shadow:0 10px 24px #e2330f40}.au .cta:disabled{opacity:.6;cursor:wait}
.au-foot{text-align:center;margin-top:18px;color:var(--mute)}.au-foot a{color:var(--red)!important;font-weight:700}
`;

export default function AuthLayout({
    heroTitle,
    heroSub,
    title,
    submitLabel,
    loading,
    onSubmit,
    error,
    tabs,
    maxWidth = 460,
    children,
    footer,
}: Props) {
    const a = useAuthText();
    const navigate = useNavigate();
    const login = tabs?.kind === "login";
    const back = useContext(OverlayContext)?.back ?? ROUTES.home;

    return (
        <>
            <style>{CSS}</style>
            <div
                id="ov"
                className="on"
                onClick={(e) => e.target === e.currentTarget && navigate(back)}
            >
                <div id="sh" style={{ width: `min(${maxWidth}px,100%)` }}>
                    <form className="au frm" onSubmit={onSubmit} noValidate>
                        <button
                            type="button"
                            className="au-close"
                            onClick={() => navigate(back)}
                            aria-label={a("cancel")}
                        >
                            <Ico d={ICONS.close} />
                        </button>
                        <div className="au-hero">
                            <h2>{heroTitle}</h2>
                            <p>{heroSub}</p>
                        </div>
                        {tabs && (
                            <nav className="au-tabs">
                                <Link
                                    className={
                                        tabs.active === "customer" ? "on" : ""
                                    }
                                    to={login ? ROUTES.login : ROUTES.register}
                                >
                                    {a("portalCustomer")}
                                </Link>
                                <Link
                                    className={
                                        tabs.active === "store" ? "on" : ""
                                    }
                                    to={
                                        login
                                            ? AUTH_ROUTES.storeLogin
                                            : AUTH_ROUTES.storeRegister
                                    }
                                >
                                    {a("portalStore")}
                                </Link>
                            </nav>
                        )}
                        <h3>{title}</h3>
                        {children}
                        {error && (
                            <p className="au-error" role="alert">
                                <Ico d={ICONS.alert} />
                                {error}
                            </p>
                        )}
                        <button className="btn cta" disabled={loading}>
                            {submitLabel}
                        </button>
                        {footer && <p className="au-foot">{footer}</p>}
                    </form>
                </div>
            </div>
        </>
    );
}
