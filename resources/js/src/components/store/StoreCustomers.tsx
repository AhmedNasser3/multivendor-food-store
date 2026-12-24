import { useEffect, useState } from "react";
import axios from "../../lib/axios";
import { Contact, Pager, date, money, type Meta } from "./salesShared";

type Customer = { id: number; name: string; phone: string | null; email: string | null; orders: number; spent: number | string; first_order: string; last_order: string };
type Data = { data: Customer[]; meta: Meta; currency: string; stats: { customers: number; returning: number; sales: number } };

export default function StoreCustomers({ onOrders }: { onOrders: (c: { id: number; name: string }) => void }) {
    const [res, setRes] = useState<Data | null>(null);
    const [q, setQ] = useState("");
    const [sort, setSort] = useState("last");
    const [page, setPage] = useState(1);
    const [error, setError] = useState("");

    useEffect(() => {
        let live = true;
        const t = setTimeout(() => {
            axios.get("/api/store/my/customers", { params: { q: q || undefined, sort, page } })
                .then((r) => { if (live) { setRes(r.data); setError(""); } })
                .catch(() => { if (live) setError("تعذر تحميل العملاء"); });
        }, 300);
        return () => { live = false; clearTimeout(t); };
    }, [q, sort, page]);

    if (!res) return <p className="hint">{error || "جاري التحميل…"}</p>;

    return (
        <div>
            <div className="ph"><h1>العملاء</h1><p>كل اللي طلبوا من متجرك.</p></div>
            <div className="g g4 mb14">
                {([["إجمالي العملاء", res.stats.customers, "or"], ["طلبوا أكتر من مرة", res.stats.returning, "ok"], ["مبيعات مكتملة", money(res.stats.sales, res.currency), "info"]] as const).map(([l, v, c]) => (
                    <div className="kpi" key={l} style={{ borderInlineStart: `4px solid var(--${c})` }}><div><small>{l}</small><b>{v}</b></div></div>
                ))}
            </div>
            <div className="tools">
                <label className="sr"><input className="f" style={{ paddingInlineStart: 14 }} type="search" placeholder="ابحث بالاسم أو الجوال" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></label>
                <select className="f" aria-label="الترتيب" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                    <option value="last">آخر طلب</option><option value="orders">الأكثر طلباً</option><option value="spent">الأعلى إنفاقاً</option>
                </select>
            </div>
            {error && <p className="empty">{error}</p>}
            {res.data.length === 0 ? <div className="empty">لا يوجد عملاء</div> : (
                <div className="tw">
                    <table className="rt">
                        <thead><tr><th>العميل</th><th>الجوال</th><th>الطلبات</th><th>الإنفاق</th><th>أول طلب</th><th>آخر طلب</th><th className="ac" /></tr></thead>
                        <tbody>
                            {res.data.map((c) => (
                                <tr key={c.id}>
                                    <td className="t0">
                                        <div className="nm"><span className="av">{c.name.charAt(0)}</span><div><b>{c.name}</b><small>{c.email}</small></div></div>
                                    </td>
                                    <td data-label="الجوال"><bdi dir="ltr">{c.phone ?? "—"}</bdi></td>
                                    <td data-label="الطلبات"><span className={`bd t-${c.orders > 1 ? "ok" : "mu"}`}>{c.orders}</span></td>
                                    <td data-label="الإنفاق"><b>{money(c.spent, res.currency)}</b></td>
                                    <td data-label="أول طلب" className="mu">{date(c.first_order)}</td>
                                    <td data-label="آخر طلب" className="mu">{date(c.last_order)}</td>
                                    <td className="ac"><div className="rowa"><Contact phone={c.phone} /><button type="button" className="mini" onClick={() => onOrders(c)}>طلباته</button></div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Pager meta={res.meta} go={setPage} />
        </div>
    );
}
