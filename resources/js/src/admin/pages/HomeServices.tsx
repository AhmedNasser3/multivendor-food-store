import type { CSSProperties } from "react";
import StoreTypeIcon from "../components/StoreTypeIcon";
import {
    usePublicStoreTypes,
    type PublicStoreType,
} from "../hooks/usePublicStoreTypes";
import { dict, type Lang } from "../../i18n"; // ⚠️ عدّل المسار لملف الترجمة بتاعك

interface Props {
    lang: Lang;
    onSelect?: (type: PublicStoreType) => void;
}

const grid: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
    gap: 12,
};
const card: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    padding: 14,
    border: "1px solid rgba(128,128,128,.25)",
    borderRadius: 16,
    background: "transparent",
    color: "inherit",
    font: "inherit",
};

export default function HomeServices({ lang, onSelect }: Props) {
    const { items, status, reload } = usePublicStoreTypes();
    const s = dict[lang];

    if (status === "loading") return <p>…</p>;
    if (status === "error") {
        return (
            <button onClick={reload}>
                {lang === "ar"
                    ? "تعذر تحميل الأقسام، حاول تاني"
                    : "Could not load categories, retry"}
            </button>
        );
    }

    const section = (title: string, list: PublicStoreType[], closed: boolean) =>
        list.length > 0 && (
            <section>
                <h2>{title}</h2>
                <div style={grid}>
                    {list.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            disabled={closed}
                            onClick={() => onSelect?.(c)}
                            style={{
                                ...card,
                                opacity: closed ? 0.5 : 1,
                                cursor: closed ? "default" : "pointer",
                            }}
                        >
                            <StoreTypeIcon name={c.icon} size={30} />
                            <span>
                                {lang === "en" ? c.name_en || c.name : c.name}
                            </span>
                        </button>
                    ))}
                </div>
            </section>
        );

    return (
        <>
            {section(
                s.whatToday,
                items.filter((c) => c.is_active),
                false,
            )}
            {section(
                s.soonTitle,
                items.filter((c) => !c.is_active),
                true,
            )}
        </>
    );
}
