import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Heart, Lock, LogIn, MapPin, Receipt, User, Wallet, X } from "lucide-react";
import Header from "./Header";
import BottomNav from "./BottomNav";
import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { ROUTES } from "../routes";

export type SideCat = { id: number; name: string; icon: ReactNode; locked: boolean };
interface Props {
    children: ReactNode;
    cats?: SideCat[];
    onPick?: (id: number) => void;
    query?: string;
    onQuery?: (v: string) => void;
}

export default function CustomerLayout({ children, cats = [], onPick, query, onQuery }: Props) {
    const { t, tx } = useSettings();
    const { user } = useAuth();
    const { pathname } = useLocation();
    const [side, setSide] = useState(false);
    useEffect(() => setSide(false), [pathname]);

    const account = [
        [ROUTES.me, tx({ ar: "حسابي", en: "My account" }), User],
        [ROUTES.orders, t("navOrders"), Receipt],
        ["/wishlist", t("favorite"), Heart],
        [ROUTES.me, tx({ ar: "عناويني", en: "Addresses" }), MapPin],
        [ROUTES.me, tx({ ar: "المحفظة والنقاط", en: "Wallet & points" }), Wallet],
    ] as const;

    return (
        <>
            <Header query={query} onQuery={onQuery} onMenu={() => setSide(true)} />
            <div className="wrap">
                <div className="scrim" onClick={() => setSide(false)} />
                <nav className={`side ${side ? "show" : ""}`}>
                    <div className="sh-top">
                        <span className="logo">{t("brand")}</span>
                        <button type="button" className="ib" onClick={() => setSide(false)} aria-label={tx({ ar: "إغلاق", en: "Close" })}><X /></button>
                    </div>
                    {cats.length > 0 && <small>{tx({ ar: "الأقسام", en: "Categories" })}</small>}
                    <div className="cg">
                        {cats.map((c) => (
                            <a key={c.id} href="#places" className={c.locked ? "lk" : ""}
                                onClick={(e) => { e.preventDefault(); if (!c.locked) { setSide(false); onPick?.(c.id); } }}>
                                {c.icon}{c.name}
                                {c.locked && <span className="lock"><Lock /></span>}
                            </a>
                        ))}
                    </div>
                    <small>{user ? user.name : tx({ ar: "أهلاً بك، زائر", en: "Welcome, guest" })}</small>
                    <div className="ac">
                        {account.map(([to, label, I]) => <Link key={label} to={to}><I />{label}</Link>)}
                    </div>
                    {!user && <Link className="btn" to={ROUTES.login}><LogIn />{t("loginTitle")}</Link>}
                </nav>
                <main>{children}</main>
            </div>
            <footer>
                <div className="cols">
                    <div><span className="logo">{t("brand")}</span><p>{tx({ ar: "مطاعم ومقاهي ومتاجر حيّك في مكان واحد.", en: "Your neighbourhood stores in one place." })}</p></div>
                    <div><h4>{tx({ ar: "انضم إلينا", en: "Join us" })}</h4><ul><li><Link to="/store/register" style={{ color: "inherit" }}>{tx({ ar: "سجّل متجرك", en: "Add your store" })}</Link></li></ul></div>
                    <div><h4>{tx({ ar: "المساعدة", en: "Help" })}</h4><ul><li><Link to={ROUTES.terms} style={{ color: "inherit" }}>{t("terms")}</Link></li></ul></div>
                </div>
                <p style={{ marginTop: 24 }}>© {new Date().getFullYear()} {t("brand")}</p>
            </footer>
            <BottomNav onAccount={() => setSide(true)} />
        </>
    );
}
