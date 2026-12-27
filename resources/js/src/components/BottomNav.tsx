import { useLocation, useNavigate } from "react-router-dom";
import { Home, Percent, ShoppingBag, Store, User } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { ROUTES } from "../routes";
import { useCart } from "../shop/cartStore";

export default function BottomNav({ onAccount }: { onAccount?: () => void }) {
    const { t, tx } = useSettings();
    const navigate = useNavigate();
    const { pathname, hash } = useLocation();
    const { count } = useCart();
    const items = [
        [ROUTES.home, t("navHome"), Home],
        [`${ROUTES.home}#places`, tx({ ar: "المتاجر", en: "Stores" }), Store],
        [ROUTES.cart, t("cart"), ShoppingBag],
        [`${ROUTES.home}#offers`, t("navOffers"), Percent],
    ] as const;

    return (
        <nav className="tabs">
            {items.map(([to, label, I]) => (
                <button
                    key={to}
                    type="button"
                    className={pathname + hash === to ? "on" : ""}
                    style={{ position: "relative" }}
                    onClick={() => navigate(to)}
                >
                    <I />
                    {to === ROUTES.cart && count > 0 && (
                        <span className="badge en">{count}</span>
                    )}
                    {label}
                </button>
            ))}
            <button
                type="button"
                onClick={onAccount ?? (() => navigate(ROUTES.me))}
            >
                <User />
                {t("navMe")}
            </button>
        </nav>
    );
}
