import { NavLink } from "react-router-dom";
import { adminPath } from "./adminNav";
import { useAdminLang } from "../../i18n/AdminLang";

const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    receipt:
        '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8"/>',
    store: '<path d="M3 9l1.5-5h15L21 9M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 13v8h14v-8M10 21v-5h4v5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
} as const;

const Icon = ({ name }: { name: keyof typeof P }) => (
    <svg
        className="ic"
        viewBox="0 0 24 24"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: P[name] }}
    />
);

const ITEMS: { id: string; label: string; icon: keyof typeof P }[] = [
    { id: "dash", label: "الرئيسية", icon: "home" },
    { id: "orders", label: "الطلبات", icon: "receipt" },
    { id: "stores", label: "المتاجر", icon: "store" },
    { id: "cats", label: "الأقسام", icon: "grid" },
];

interface Props {
    badges?: Record<string, number>;
    onMore: () => void;
}

/** شريط التنقل السفلي للموبايل (الـ CSS بيخفيه على الديسكتوب). */
export default function AdminBottomNav({ badges = {}, onMore }: Props) {
    const { t } = useAdminLang();
    return (
        <nav className="bnav" id="bn" aria-label={t("التنقل السريع")}>
            {ITEMS.map((i) => (
                <NavLink
                    key={i.id}
                    to={adminPath(i.id)}
                    className={({ isActive }) => (isActive ? "on" : "")}
                >
                    <Icon name={i.icon} />
                    <span>{t(i.label)}</span>
                    {badges[i.id] ? (
                        <span className="bg">{badges[i.id]}</span>
                    ) : null}
                </NavLink>
            ))}
            <button type="button" onClick={onMore} aria-label={t("المزيد")}>
                <Icon name="menu" />
                <span>{t("المزيد")}</span>
            </button>
        </nav>
    );
}
