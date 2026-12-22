import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios, { ensureCsrf } from "../../lib/axios";
import { parseApiError } from "../../lib/apiError";

const FIELDS = [
    ["whatsapp", "رقم الواتساب", "01012345678"],
    ["facebook_url", "فيسبوك", "https://facebook.com/..."],
    ["instagram_url", "إنستجرام", "https://instagram.com/..."],
    ["tiktok_url", "تيك توك", "https://tiktok.com/@..."],
    ["website_url", "الموقع", "https://..."],
] as const;

type Links = Record<(typeof FIELDS)[number][0], string | null> & { slug: string; status: string };

export default function StoreLinks() {
    const [links, setLinks] = useState<Links | null>(null);
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState("");

    useEffect(() => {
        axios.get("/api/store/my/links")
            .then((res) => setLinks(res.data.data))
            .catch(() => setNote("تعذر تحميل روابط التواصل"));
    }, []);

    const save = async () => {
        if (!links) return;
        setBusy(true);
        setNote("");
        try {
            await ensureCsrf();
            const res = await axios.put("/api/store/my/links", links);
            setLinks(res.data.data);
            setNote("تم الحفظ");
        } catch (e) {
            const p = parseApiError(e);
            setNote(Object.values(p.fields as Record<string, string>)[0] ?? "تعذر الحفظ");
        } finally {
            setBusy(false);
        }
    };

    if (!links) return note ? <p className="card">{note}</p> : null;

    return (
        <form className="card" onSubmit={(e) => { e.preventDefault(); save(); }}
            style={{ display: "grid", gap: 12, marginTop: 14 }}>
            <h3>الواتساب وروابط التواصل</h3>
            {FIELDS.map(([key, label, hint]) => (
                <label key={key} style={{ display: "grid", gap: 4 }}>
                    {label}
                    <input dir="ltr" placeholder={hint} value={links[key] ?? ""}
                        type={key === "whatsapp" ? "tel" : "url"}
                        onChange={(e) => setLinks({ ...links, [key]: e.target.value || null })}
                        style={{ minHeight: 44, padding: "8px 14px", border: "1.5px solid var(--ln)", borderRadius: 12, background: "var(--bg)", color: "var(--ink)", font: "inherit" }} />
                </label>
            ))}
            {note && <p role="status">{note}</p>}
            <button type="submit" className="btn" disabled={busy}>{busy ? "جاري الحفظ…" : "حفظ الروابط"}</button>
            {links.status === "active" && <Link to={`/s/${links.slug}`}>شوف صفحة متجرك</Link>}
        </form>
    );
}
