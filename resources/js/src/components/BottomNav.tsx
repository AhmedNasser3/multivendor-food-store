import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icon";
import { useSettings } from "../context/SettingsContext";
import { ROUTES } from "../routes";

const ITEMS = [
    ["home", "home", "navHome"],
    ["offers", "flame", "navOffers"],
    ["games", "wheel", "navGames"],
    ["orders", "receipt", "navOrders"],
    ["me", "user", "navMe"],
] as const;

export default function BottomNav() {
    const { t } = useSettings();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <nav className="nv">
            <div>
                {ITEMS.map(([key, icon, label]) => (
                    <button
                        key={key}
                        type="button"
                        className={pathname === ROUTES[key] ? "on" : ""}
                        onClick={() => navigate(ROUTES[key])}
                    >
                        <em>
                            <Icon n={icon} />
                        </em>
                        {t(label)}
                    </button>
                ))}
            </div>
        </nav>
    );
}
