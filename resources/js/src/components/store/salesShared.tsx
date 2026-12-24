export type Meta = { page: number; last: number; total: number };

export const money = (piastres: number | string, currency = "EGP") =>
    `${(Number(piastres) / 100).toLocaleString("en-US")} ${currency}`;

export const date = (v: string) =>
    new Date(v.replace(" ", "T")).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" });

export function Contact({ phone }: { phone: string | null }) {
    if (!phone) return null;
    const n = phone.replace(/\D/g, "");
    const intl = /^01\d{9}$/.test(n) ? `2${n}` : /^05\d{8}$/.test(n) ? `966${n.slice(1)}` : n;
    return (
        <>
            <a className="mini" href={`tel:${phone}`}>اتصال</a>
            <a className="mini ok" href={`https://wa.me/${intl}`} target="_blank" rel="noreferrer">واتساب</a>
        </>
    );
}

export function Pager({ meta, go }: { meta: Meta; go: (p: number) => void }) {
    if (meta.last <= 1) return null;
    const pages = Array.from({ length: meta.last }, (_, i) => i + 1)
        .filter((p) => p === 1 || p === meta.last || Math.abs(p - meta.page) <= 1);
    return (
        <div className="pgr">
            <button type="button" disabled={meta.page <= 1} onClick={() => go(meta.page - 1)}>‹</button>
            {pages.map((p, i) => (
                <span key={p}>
                    {i > 0 && p - pages[i - 1] > 1 && "… "}
                    <button type="button" className={p === meta.page ? "on" : ""} onClick={() => go(p)}>{p}</button>
                </span>
            ))}
            <button type="button" disabled={meta.page >= meta.last} onClick={() => go(meta.page + 1)}>›</button>
        </div>
    );
}
