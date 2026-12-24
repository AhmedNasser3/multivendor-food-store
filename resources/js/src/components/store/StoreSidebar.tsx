export type StorePage = "overview" | "orders" | "customers" | "profile" | "hours" | "menu" | "offers";

const LINKS: [StorePage, string, string][] = [
    ["overview", "الرئيسية", "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"],
    ["orders", "الطلبات", "M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8"],
    ["customers", "العملاء", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 7M18 15c2.500.7 4 2.800 4 6"],
    ["profile", "بيانات المتجر", "M3 9l1.5-5h15L21 9M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 13v8h14v-8"],
    ["hours", "المواعيد وطرق الطلب", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2"],
    ["menu", "المنيو", "M4 6h16M4 12h16M4 18h10"],
    ["offers", "العروض", "M3 12V3h9l9 9-9 9-9-9zM7.5 7.5h.01"],
];

interface Props {
    name: string;
    logo: string | null;
    page: StorePage;
    onNavigate: (page: StorePage) => void;
}

export default function StoreSidebar({ name, logo, page, onNavigate }: Props) {
    return (
        <aside className="sb" aria-label="القائمة الرئيسية">
            <div className="brand">
                <span className="lg">{logo ? <img className="sp-mark" src={logo} alt="" /> : name.charAt(0)}</span>
                <span className="bn"><b>{name}</b><small>لوحة المتجر</small></span>
            </div>
            <div className="sgt">المتجر</div>
            {LINKS.map(([key, label, d]) => (
                <button type="button" key={key} className={`sl sp-link ${page === key ? "on" : ""}`} onClick={() => onNavigate(key)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
                    <span className="nl">{label}</span>
                </button>
            ))}
        </aside>
    );
}
