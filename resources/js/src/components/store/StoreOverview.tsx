import { useCallback, useEffect, useState, type CSSProperties } from "react";
import axios from "../../lib/axios";
import type { StorePage } from "./StoreSidebar";

type Stats = {
    currency: string;
    sales: number;
    prev_sales: number;
    net: number;
    commission: number;
    orders: number;
    prev_orders: number;
    avg: number;
    active_orders: number;
    customers: number;
    products: number;
    rating: number;
    rating_count: number;
    payout_pending: number;
    payout_paid: number;
    days: { label: string; total: number }[];
    statuses: Record<string, number>;
    top: { name: string; qty: number; total: number }[];
};

const STATUS: Record<string, [string, string]> = {
    pending: ["جديد", "warn"],
    accepted: ["مقبول", "info"],
    preparing: ["بيتحضر", "vio"],
    ready: ["جاهز", "tea"],
    out_for_delivery: ["في الطريق", "or"],
    completed: ["مكتمل", "ok"],
    cancelled: ["ملغي", "bad"],
    rejected: ["مرفوض", "mu"],
};

const ICONS = {
    money: "M12 2v20M17 6H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6",
    wallet: "M3 7h18v13H3zM3 7l12-4v4M16 13.5h2",
    orders: "M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8",
    trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
    users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6",
    star: "m12 3 2.800 5.800 6.200.9-4.500 4.400 1.100 6.200L12 17.300 6.400 20.300l1.100-6.200L3 9.700l6.200-.9z",
    menu: "M4 6h16M4 12h16M4 18h10",
    offers: "M3 12V3h9l9 9-9 9-9-9zM7.5 7.5h.01",
    hours: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
    profile: "M3 9l1.500-5h15L21 9M5 10v11h14V10",
};

const Icon = ({ d }: { d: string }) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
    >
        <path d={d} />
    </svg>
);
const tint = (c: string) => ({ "--c": `var(--${c})` }) as CSSProperties;

const NAV: [StorePage, string, keyof typeof ICONS][] = [
    ["orders", "الطلبات", "orders"],
    ["menu", "المنيو", "menu"],
    ["offers", "العروض", "offers"],
    ["customers", "العملاء", "users"],
    ["hours", "المواعيد", "hours"],
    ["profile", "بيانات المتجر", "profile"],
];

export default function StoreOverview({
    onNavigate,
}: {
    onNavigate: (p: StorePage) => void;
}) {
    const [days, setDays] = useState(7);
    const [data, setData] = useState<Stats | null>(null);
    const [error, setError] = useState(false);
    const [tick, setTick] = useState(0);
    const reload = useCallback(() => setTick((t) => t + 1), []);

    useEffect(() => {
        let alive = true;
        setError(false);
        setData(null);
        axios
            .get("/api/store/my/overview", { params: { days } })
            .then((r) => alive && setData(r.data))
            .catch(() => alive && setError(true));
        return () => {
            alive = false;
        };
    }, [days, tick]);

    const money = (v: number) =>
        `${(v / 100).toLocaleString("en-US")} ${data?.currency ?? "EGP"}`;

    const delta = (a: number, b: number) => {
        if (!b) return null;
        const v = Math.round(((a - b) / b) * 100);
        return (
            <span className={`dl ${v >= 0 ? "up" : "dn"}`}>
                {v >= 0 ? "▲" : "▼"} {Math.abs(v)}% عن الفترة اللي فاتت
            </span>
        );
    };

    const kpi = (
        label: string,
        value: string | number,
        icon: keyof typeof ICONS,
        color: string,
        sub?: React.ReactNode,
    ) => (
        <div className="kpi" style={tint(color)}>
            <span className="ki">
                <Icon d={ICONS[icon]} />
            </span>
            <div style={{ minWidth: 0 }}>
                <small>{label}</small>
                <b>{value}</b>
                {sub && <small>{sub}</small>}
            </div>
        </div>
    );

    const max = Math.max(1, ...(data?.days.map((d) => d.total) ?? []));
    const step = Math.ceil((data?.days.length ?? 1) / 8);
    const topMax = Math.max(1, ...(data?.top.map((p) => p.total) ?? []));

    return (
        <div>
            <div className="g g3 mb14">
                {NAV.map(([page, label, icon]) => (
                    <button
                        key={page}
                        type="button"
                        className="att"
                        onClick={() => onNavigate(page)}
                        style={{
                            width: "100%",
                            font: "inherit",
                            color: "inherit",
                            textAlign: "start",
                            cursor: "pointer",
                        }}
                    >
                        <span className="ki" style={{ color: "var(--or)" }}>
                            <Icon d={ICONS[icon]} />
                        </span>
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            <div className="chips">
                {[7, 14, 30].map((n) => (
                    <button
                        key={n}
                        type="button"
                        className={n === days ? "on" : ""}
                        onClick={() => setDays(n)}
                    >
                        {n} يوم
                    </button>
                ))}
            </div>

            {error ? (
                <div className="empty">
                    <p>تعذر تحميل الإحصائيات.</p>
                    <button type="button" className="btn" onClick={reload}>
                        إعادة المحاولة
                    </button>
                </div>
            ) : !data ? (
                <p className="mu">جاري التحميل…</p>
            ) : (
                <>
                    <div className="g g4 mb14">
                        {kpi(
                            "إجمالي المبيعات",
                            money(data.sales),
                            "money",
                            "or",
                            delta(data.sales, data.prev_sales),
                        )}
                        {kpi(
                            "صافي ربحك",
                            money(data.net),
                            "wallet",
                            "ok",
                            `عمولة المنصة ${money(data.commission)}`,
                        )}
                        {kpi(
                            "الطلبات",
                            data.orders,
                            "orders",
                            "info",
                            delta(data.orders, data.prev_orders),
                        )}
                        {kpi(
                            "متوسط الطلب",
                            money(data.avg),
                            "trend",
                            "vio",
                            "من الطلبات المكتملة",
                        )}
                        {kpi(
                            "طلبات شغالة دلوقتي",
                            data.active_orders,
                            "hours",
                            "warn",
                        )}
                        {kpi(
                            "العملاء",
                            data.customers,
                            "users",
                            "tea",
                            "في الفترة",
                        )}
                        {kpi(
                            "التقييم",
                            data.rating_count
                                ? `${data.rating.toFixed(1)} / 5`
                                : "—",
                            "star",
                            "warn",
                            `${data.rating_count} تقييم`,
                        )}
                        {kpi("المنتجات", data.products, "menu", "or")}
                    </div>

                    <div className="g gm mb14">
                        <div className="card">
                            <div className="sh">
                                <h3>المبيعات اليومية</h3>
                                <small className="mu">النهارده بالأحمر</small>
                            </div>
                            <div className="chart">
                                <svg
                                    viewBox="0 0 560 210"
                                    role="img"
                                    aria-label="المبيعات اليومية"
                                >
                                    {[0, 1, 2, 3, 4].map((i) => {
                                        const y = 184 - 43 * i;
                                        return (
                                            <g key={i}>
                                                <line
                                                    x1="44"
                                                    x2="552"
                                                    y1={y}
                                                    y2={y}
                                                    className="gl"
                                                />
                                                <text
                                                    x="38"
                                                    y={y + 4}
                                                    textAnchor="end"
                                                    className="gt"
                                                >
                                                    {Math.round(
                                                        (max * i) / 400,
                                                    )}
                                                </text>
                                            </g>
                                        );
                                    })}
                                    {data.days.map((d, i) => {
                                        const bw = 508 / data.days.length;
                                        const w = Math.min(bw * 0.62, 34);
                                        const x = 44 + bw * i + (bw - w) / 2;
                                        const h = (d.total / max) * 172;
                                        return (
                                            <g key={d.label}>
                                                <rect
                                                    x={x}
                                                    y={184 - h}
                                                    width={w}
                                                    height={h}
                                                    rx="3"
                                                    className={`bar-r ${i === data.days.length - 1 ? "hi" : ""}`}
                                                >
                                                    <title>{`${d.label}: ${money(d.total)}`}</title>
                                                </rect>
                                                {i % step === 0 && (
                                                    <text
                                                        x={x + w / 2}
                                                        y="202"
                                                        textAnchor="middle"
                                                        className="gt"
                                                    >
                                                        {d.label}
                                                    </text>
                                                )}
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                        <div className="card">
                            <h3>حالات الطلبات</h3>
                            {Object.entries(data.statuses).map(([key, n]) => (
                                <div className="ln" key={key}>
                                    <span>
                                        <i
                                            className="dotc"
                                            style={tint(
                                                STATUS[key]?.[1] ?? "mu",
                                            )}
                                        />{" "}
                                        {STATUS[key]?.[0] ?? key}
                                    </span>
                                    <b>{n}</b>
                                </div>
                            ))}
                            {!data.orders && (
                                <p className="mu">مفيش طلبات في الفترة دي.</p>
                            )}
                        </div>
                    </div>

                    <div className="g gm">
                        <div className="card">
                            <h3>الأكثر مبيعًا</h3>
                            {data.top.map((p) => (
                                <div key={p.name}>
                                    <div className="ln">
                                        <span>
                                            {p.name}{" "}
                                            <small className="mu">
                                                ({p.qty} قطعة)
                                            </small>
                                        </span>
                                        <b>{money(p.total)}</b>
                                    </div>
                                    <div className="bar">
                                        <i
                                            style={{
                                                width: `${(p.total / topMax) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                            {!data.top.length && (
                                <p className="mu">لسه مفيش مبيعات.</p>
                            )}
                        </div>
                        <div className="card">
                            <h3>التسويات</h3>
                            <div className="ln">
                                <span>مستني التحويل</span>
                                <b>{money(data.payout_pending)}</b>
                            </div>
                            <div className="ln">
                                <span>اتحول لك</span>
                                <b>{money(data.payout_paid)}</b>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
