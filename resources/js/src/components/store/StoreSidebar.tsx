export type StorePage = "profile" | "hours" | "menu" | "offers";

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
                <span className="lg">
                    {logo ? <img className="sp-mark" src={logo} alt="" /> : name.charAt(0)}
                </span>
                <span className="bn">
                    <b>{name}</b>
                    <small>لوحة المتجر</small>
                </span>
            </div>
            <div className="sgt">المتجر</div>
            <button type="button" className={`sl sp-link ${page === "profile" ? "on" : ""}`} onClick={() => onNavigate("profile")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 9l1.5-5h15L21 9M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 13v8h14v-8" />
                </svg>
                <span className="nl">بيانات المتجر</span>
            </button>
            <button type="button" className={`sl sp-link ${page === "hours" ? "on" : ""}`} onClick={() => onNavigate("hours")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
                </svg>
                <span className="nl">المواعيد وطرق الطلب</span>
            </button>
            <button type="button" className={`sl sp-link ${page === "menu" ? "on" : ""}`} onClick={() => onNavigate("menu")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 6h16M4 12h16M4 18h10" />
                </svg>
                <span className="nl">المنيو</span>
            </button>
            <button type="button" className={`sl sp-link ${page === "offers" ? "on" : ""}`} onClick={() => onNavigate("offers")}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12V3h9l9 9-9 9-9-9z" /><circle cx="7.5" cy="7.5" r="1.5" />
                </svg>
                <span className="nl">العروض</span>
            </button>
        </aside>
    );
}
