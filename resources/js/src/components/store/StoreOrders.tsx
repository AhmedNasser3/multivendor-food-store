import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import axios, { ensureCsrf } from "../../lib/axios";
import { Contact, Pager, date, money, type Meta } from "./salesShared";

/* ───────── ثوابت ───────── */
const ST: Record<
    string,
    { label: string; action: string; c: string; icon: string }
> = {
    pending: {
        label: "جديد",
        action: "طلب جديد",
        c: "#2563eb",
        icon: "M12 8v4l2 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    },
    accepted: {
        label: "مقبول",
        action: "قبول الطلب",
        c: "#0d9488",
        icon: "M5 12l4 4L19 6",
    },
    preparing: {
        label: "جاري التجهيز",
        action: "بدء التجهيز",
        c: "#d97706",
        icon: "M4 11h16l-1 8H5zM8 11V8a4 4 0 0 1 8 0v3",
    },
    ready: {
        label: "جاهز",
        action: "الطلب جاهز",
        c: "#ea580c",
        icon: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    },
    out_for_delivery: {
        label: "خرج للتوصيل",
        action: "خرج للتوصيل",
        c: "#7c3aed",
        icon: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    },
    completed: {
        label: "مكتمل",
        action: "إكمال الطلب",
        c: "#16a34a",
        icon: "M2 13l4 4L14 7M10 16l1 1 10-10",
    },
    cancelled: {
        label: "ملغي",
        action: "إلغاء الطلب",
        c: "#dc2626",
        icon: "M6 6l12 12M18 6L6 18",
    },
    rejected: {
        label: "مرفوض",
        action: "رفض الطلب",
        c: "#be123c",
        icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM6 6l12 12",
    },
};
const TYPES: Record<string, string> = {
    pickup: "استلام",
    delivery: "توصيل",
    dine_in: "في المكان",
};
const NEGATIVE = ["cancelled", "rejected"];
const flowOf = (type: string) =>
    type === "delivery"
        ? [
              "pending",
              "accepted",
              "preparing",
              "ready",
              "out_for_delivery",
              "completed",
          ]
        : ["pending", "accepted", "preparing", "ready", "completed"];

/* ───────── الأنواع ───────── */
type Row = {
    id: number;
    order_number: string;
    type: string;
    status: string;
    payment_status: string;
    total_amount: number;
    currency: string;
    created_at: string;
    name: string;
    phone: string | null;
    next: string[];
};
type Detail = Row & {
    subtotal: number;
    discount_amount: number;
    delivery_fee: number;
    tax_amount: number;
    tip_amount: number;
    customer_notes: string | null;
    table_number: string | null;
    cancellation_reason: string | null;
    delivery_address: Record<string, unknown> | null;
    items: {
        id: number;
        product_name: string;
        variant_name: string | null;
        quantity: number;
        line_total: number;
        notes: string | null;
        options: { id: number; option_name: string }[];
    }[];
    history: {
        to_status: string;
        note: string | null;
        created_at: string;
        by: string | null;
    }[];
};
type ListRes = { data: Row[]; meta: Meta; counts: Record<string, number> };
type Toast = { id: number; kind: "ok" | "bad" | "info"; text: string };
type Ask = { order: Row; to: string | null };

/* ───────── أدوات ───────── */
const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d={d} />
    </svg>
);
const tint = (s: string) =>
    ({ "--c": ST[s]?.c ?? "#64748b" }) as React.CSSProperties;
const Badge = ({ s }: { s: string }) => (
    <span className="so-badge" style={tint(s)}>
        <i />
        {ST[s]?.label ?? s}
    </span>
);

function usePref<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(() => {
        try {
            const v = localStorage.getItem(key);
            return v === null ? initial : (JSON.parse(v) as T);
        } catch {
            return initial;
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            /* التخزين مقفول */
        }
    }, [key, value]);
    return [value, setValue] as const;
}

const Switch = ({
    on,
    onChange,
    label,
}: {
    on: boolean;
    onChange: (v: boolean) => void;
    label: string;
}) => (
    <button
        type="button"
        role="switch"
        aria-checked={on}
        className="so-switch"
        onClick={() => onChange(!on)}
    >
        <span className="so-track">
            <span />
        </span>
        {label}
    </button>
);

function Segmented({
    value,
    options,
    onChange,
    label,
}: {
    value: string;
    options: [string, string][];
    onChange: (v: string) => void;
    label: string;
}) {
    return (
        <div className="so-seg" role="group" aria-label={label}>
            {options.map(([k, l]) => (
                <button
                    type="button"
                    key={k}
                    aria-pressed={value === k}
                    onClick={() => onChange(k)}
                >
                    {l}
                </button>
            ))}
        </div>
    );
}

const Progress = ({ o }: { o: Row }) => {
    const flow = flowOf(o.type);
    const at = flow.indexOf(o.status);
    return (
        <div className="so-progress" style={tint(o.status)}>
            {flow.map((s, i) => (
                <span key={s} className={at >= i || at < 0 ? "on" : ""} />
            ))}
        </div>
    );
};

const Skeleton = ({ table }: { table: boolean }) => (
    <div
        className={table ? "so-sk-list" : "so-grid"}
        aria-busy="true"
        aria-label="جاري التحميل"
    >
        {Array.from({ length: 6 }, (_, i) =>
            table ? (
                <div key={i} className="so-sk so-sk-row" />
            ) : (
                <div key={i} className="so-card">
                    <div className="so-row">
                        <div
                            className="so-sk"
                            style={{ width: 90, height: 18 }}
                        />
                        <div
                            className="so-sk"
                            style={{ width: 70, height: 24, borderRadius: 99 }}
                        />
                    </div>
                    <div
                        className="so-row"
                        style={{ justifyContent: "flex-start" }}
                    >
                        <div
                            className="so-sk"
                            style={{ width: 42, height: 42, borderRadius: 14 }}
                        />
                        <div
                            className="so-sk"
                            style={{ width: "50%", height: 14 }}
                        />
                    </div>
                    <div className="so-sk" style={{ height: 5 }} />
                    <div className="so-sk" style={{ height: 42 }} />
                </div>
            ),
        )}
    </div>
);

const localDay = (daysAgo: number) => {
    const d = new Date(Date.now() - daysAgo * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* ───────── الصفحة ───────── */
export default function StoreOrders({
    customer,
    onClearCustomer,
}: {
    customer: { id: number; name: string } | null;
    onClearCustomer: () => void;
}) {
    const [f, setF] = useState({
        q: "",
        status: "",
        type: "",
        from: "",
        to: "",
        per_page: 10,
        page: 1,
    });
    const [search, setSearch] = useState("");
    const [res, setRes] = useState<ListRes | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [openRow, setOpenRow] = useState<Row | null>(null);
    const [detail, setDetail] = useState<Detail | null>(null);
    const [ask, setAsk] = useState<Ask | null>(null);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState<number[]>([]);
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [view, setView] = usePref("so.view", "cards");
    const [live, setLive] = usePref("so.live", true);
    const [sound, setSound] = usePref("so.sound", false);
    const [wide, setWide] = useState(
        () => window.matchMedia("(min-width: 900px)").matches,
    );

    const drawer = useRef<HTMLDialogElement>(null);
    const sheet = useRef<HTMLDialogElement>(null);
    const audio = useRef<AudioContext | null>(null);
    const listCache = useRef(new Map<string, ListRes>());
    const detailCache = useRef(new Map<number, Detail>());
    const abort = useRef<AbortController | null>(null);
    const openId = useRef<number | null>(null);
    const lastPending = useRef<{ key: string; n: number } | null>(null);
    const toastId = useRef(0);

    const set = (patch: Partial<typeof f>) =>
        setF((x) => ({ ...x, page: 1, ...patch }));

    const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
        const id = ++toastId.current;
        setToasts((t) => [...t.slice(-2), { id, kind, text }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
    }, []);

    const beep = useCallback(() => {
        try {
            const ctx = (audio.current ??= new AudioContext());
            void ctx.resume();
            [880, 1175].forEach((hz, i) => {
                const osc = ctx.createOscillator(),
                    gain = ctx.createGain(),
                    t = ctx.currentTime + i * 0.16;
                osc.frequency.value = hz;
                gain.gain.setValueAtTime(0.15, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
                osc.connect(gain).connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.16);
            });
        } catch {
            /* المتصفح مانع الصوت */
        }
    }, []);

    /* تحميل القائمة: كاش فوري + إلغاء الطلبات القديمة */
    const load = useCallback(
        async (silent = false) => {
            abort.current?.abort();
            const ctl = (abort.current = new AbortController());
            const params = Object.fromEntries(
                Object.entries({ ...f, customer: customer?.id }).filter(
                    ([, v]) => v,
                ),
            );
            const key = JSON.stringify(params);
            const cached = listCache.current.get(key);
            if (cached) setRes(cached);
            setLoading(!cached && !silent);
            setRefreshing(true);
            try {
                const { data } = await axios.get<ListRes>(
                    "/api/store/my/orders",
                    { params, signal: ctl.signal },
                );
                if (ctl.signal.aborted) return;
                listCache.current.set(key, data);
                setRes(data);
                setError("");
                const scope = JSON.stringify([
                    f.q,
                    f.type,
                    f.from,
                    f.to,
                    customer?.id,
                ]);
                const n = Number(data.counts.pending ?? 0);
                if (
                    lastPending.current?.key === scope &&
                    n > lastPending.current.n
                ) {
                    toast("وصلك طلب جديد 🔔", "info");
                    if (sound) beep();
                }
                lastPending.current = { key: scope, n };
            } catch (e: any) {
                if (ctl.signal.aborted) return;
                if (!cached && !silent) setRes(null);
                setError(e?.response?.data?.message ?? "تعذر تحميل الطلبات");
            } finally {
                if (!ctl.signal.aborted) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [f, customer, sound, beep, toast],
    );

    // دايماً أحدث نسخة من load للتحديث التلقائي وبعد تغيير الحالة
    const loadRef = useRef(load);
    loadRef.current = load;

    useEffect(() => {
        void loadRef.current();
    }, [f, customer]);
    useEffect(() => () => abort.current?.abort(), []);
    useEffect(() => {
        if (!live) return;
        const tick = () => {
            if (!document.hidden) void loadRef.current(true);
        };
        const every = setInterval(tick, 20000);
        document.addEventListener("visibilitychange", tick);
        return () => {
            clearInterval(every);
            document.removeEventListener("visibilitychange", tick);
        };
    }, [live]);
    useEffect(() => {
        if (search === f.q) return;
        const t = setTimeout(
            () => setF((x) => ({ ...x, q: search, page: 1 })),
            250,
        );
        return () => clearTimeout(t);
    }, [search, f.q]);
    useEffect(() => {
        const m = window.matchMedia("(min-width: 900px)");
        const on = () => setWide(m.matches);
        m.addEventListener("change", on);
        return () => m.removeEventListener("change", on);
    }, []);
    useEffect(() => {
        if (openRow && !drawer.current?.open) drawer.current?.showModal();
    }, [openRow]);
    useEffect(() => {
        if (ask && !sheet.current?.open) sheet.current?.showModal();
    }, [ask]);

    const fetchDetail = async (id: number) => {
        const { data } = await axios.get(`/api/store/my/orders/${id}`);
        detailCache.current.set(id, data.data);
        return data.data as Detail;
    };
    const prefetch = (id: number) => {
        if (!detailCache.current.has(id)) fetchDetail(id).catch(() => {});
    };

    const show = async (o: Row) => {
        openId.current = o.id;
        setOpenRow(o);
        setDetail(detailCache.current.get(o.id) ?? null);
        try {
            const d = await fetchDetail(o.id);
            if (openId.current === o.id) setDetail(d);
        } catch {
            toast("تعذر فتح الطلب", "bad");
            if (openId.current === o.id) drawer.current?.close();
        }
    };

    /* تغيير الحالة: يظهر فوراً ويرجع لو السيرفر رفض */
    const apply = async (o: Row, to: string, reason: string | null) => {
        abort.current?.abort();
        setRefreshing(false);
        setBusy((b) => [...b, o.id]);
        const before = res;
        const patch = (row: Partial<Row>) =>
            setRes(
                (r) =>
                    r && {
                        ...r,
                        data: r.data.map((x) =>
                            x.id === o.id ? { ...x, ...row } : x,
                        ),
                    },
            );
        patch({ status: to, next: [] });
        try {
            await ensureCsrf();
            const { data } = await axios.patch(
                `/api/store/my/orders/${o.id}/status`,
                { status: to, note: reason },
            );
            const d = data.data as Detail;
            detailCache.current.set(o.id, d);
            listCache.current.clear();
            patch({
                status: d.status,
                next: d.next,
                payment_status: d.payment_status,
            });
            if (openId.current === o.id) {
                setDetail(d);
                setOpenRow(
                    (x) => x && { ...x, status: d.status, next: d.next },
                );
            }
            toast(`طلب #${o.order_number}: ${ST[to].label}`);
        } catch (e: any) {
            setRes(before);
            toast(e?.response?.data?.message ?? "تعذر تغيير الحالة", "bad");
        } finally {
            setBusy((b) => b.filter((id) => id !== o.id));
            void loadRef.current(true);
        }
    };

    const request = (o: Row, to: string) => {
        if (NEGATIVE.includes(to) || to === "completed") {
            setNote("");
            setAsk({ order: o, to });
        } else void apply(o, to, null);
    };
    const confirm = () => {
        if (!ask?.to) return;
        const { order, to } = ask;
        sheet.current?.close();
        void apply(
            order,
            to,
            NEGATIVE.includes(to) ? note.trim() || null : null,
        );
    };

    const actions = (o: Row) => {
        if (!o.next.length) return null;
        const main = NEGATIVE.includes(o.next[0]) ? null : o.next[0];
        return (
            <>
                {main && (
                    <button
                        type="button"
                        className="so-btn so-main"
                        style={tint(main)}
                        disabled={busy.includes(o.id)}
                        onClick={() => request(o, main)}
                    >
                        <Icon d={ST[main].icon} />
                        {ST[main].action}
                    </button>
                )}
                <button
                    type="button"
                    className="so-btn so-more"
                    aria-label="خيارات الحالة"
                    disabled={busy.includes(o.id)}
                    onClick={() => setAsk({ order: o, to: null })}
                >
                    <Icon d="M5 12h.01M12 12h.01M19 12h.01" />
                </button>
            </>
        );
    };

    const counts = res?.counts ?? {};
    const num = (k: string) => Number(counts[k] ?? 0);
    const all = Object.keys(counts).reduce((a, k) => a + num(k), 0);
    const range =
        !f.from && !f.to
            ? "all"
            : f.from === localDay(0) && f.to === localDay(0)
              ? "today"
              : f.from === localDay(6) && f.to === localDay(0)
                ? "week"
                : "custom";
    const setRange = (v: string) =>
        set(
            v === "all"
                ? { from: "", to: "" }
                : { from: localDay(v === "today" ? 0 : 6), to: localDay(0) },
        );
    const filtered = Boolean(f.q || f.status || f.type || f.from || f.to);
    const table = wide && view === "table";

    const toastStack: ReactNode = (
        <div className="so-toasts" aria-live="polite">
            {toasts.map((t) => (
                <div key={t.id} className={`so-toast ${t.kind}`}>
                    <Icon
                        d={
                            t.kind === "bad"
                                ? "M6 6l12 12M18 6L6 18"
                                : t.kind === "info"
                                  ? ST.ready.icon
                                  : ST.accepted.icon
                        }
                    />
                    {t.text}
                </div>
            ))}
        </div>
    );

    return (
        <div className="so" dir="rtl">
            <style>{CSS}</style>
            {refreshing && <div className="so-bar" />}

            <header className="so-hero">
                <div>
                    <h1>
                        الطلبات{" "}
                        {live && (
                            <span className="so-live">
                                <i />
                                مباشر
                            </span>
                        )}
                    </h1>
                    <p>
                        {customer
                            ? `طلبات ${customer.name}`
                            : "تابع طلباتك وغيّر حالتها لحظة بلحظة"}
                    </p>
                </div>
                <div className="so-hero-tools">
                    <Switch on={live} onChange={setLive} label="تحديث تلقائي" />
                    <Switch
                        on={sound}
                        onChange={(v) => {
                            setSound(v);
                            if (v) beep();
                        }}
                        label="صوت التنبيه"
                    />
                    <button
                        type="button"
                        className="so-btn so-ghost"
                        onClick={() => load()}
                    >
                        <span className={refreshing ? "so-spin" : ""}>
                            <Icon d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
                        </span>
                        تحديث
                    </button>
                </div>
                <div className="so-stats">
                    {(
                        [
                            ["محتاجة ردك", num("pending")],
                            [
                                "قيد التنفيذ",
                                num("accepted") +
                                    num("preparing") +
                                    num("ready") +
                                    num("out_for_delivery"),
                            ],
                            ["مكتملة", num("completed")],
                        ] as const
                    ).map(([l, v]) => (
                        <div key={l}>
                            <b>{res ? v : "–"}</b>
                            <small>{l}</small>
                        </div>
                    ))}
                </div>
            </header>

            {customer && (
                <button
                    type="button"
                    className="so-customer"
                    onClick={() => {
                        set({});
                        onClearCustomer();
                    }}
                >
                    {customer.name}
                    <Icon d="M6 6l12 12M18 6L6 18" size={15} />
                </button>
            )}

            <nav className="so-tabs" aria-label="حالة الطلب">
                {["", ...Object.keys(ST)].map((k) => (
                    <button
                        type="button"
                        key={k}
                        aria-pressed={f.status === k}
                        style={tint(k)}
                        onClick={() => set({ status: k })}
                    >
                        {k && <i />}
                        {k ? ST[k].label : "الكل"}
                        <b>{k ? num(k) : all}</b>
                    </button>
                ))}
            </nav>

            <div className="so-filters">
                <label className="so-search">
                    <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
                    <input
                        type="search"
                        placeholder="رقم الطلب أو الاسم أو الجوال"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </label>
                <Segmented
                    label="النوع"
                    value={f.type}
                    onChange={(v) => set({ type: v })}
                    options={[["", "الكل"], ...Object.entries(TYPES)]}
                />
                <Segmented
                    label="الفترة"
                    value={range}
                    onChange={setRange}
                    options={[
                        ["all", "كل الوقت"],
                        ["today", "النهارده"],
                        ["week", "٧ أيام"],
                    ]}
                />
                <div className="so-dates">
                    <input
                        type="date"
                        aria-label="من تاريخ"
                        value={f.from}
                        onChange={(e) => set({ from: e.target.value })}
                    />
                    <input
                        type="date"
                        aria-label="إلى تاريخ"
                        value={f.to}
                        onChange={(e) => set({ to: e.target.value })}
                    />
                </div>
                {wide && (
                    <Segmented
                        label="طريقة العرض"
                        value={view}
                        onChange={setView}
                        options={[
                            ["cards", "كروت"],
                            ["table", "جدول"],
                        ]}
                    />
                )}
            </div>

            {error && (
                <div className="so-error" role="alert">
                    {error}
                    <button
                        type="button"
                        className="so-btn so-ghost"
                        onClick={() => load()}
                    >
                        إعادة المحاولة
                    </button>
                </div>
            )}

            {loading ? (
                <Skeleton table={table} />
            ) : !res ? null : res.data.length === 0 ? (
                <div className="so-empty">
                    <span>
                        <Icon
                            d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8"
                            size={34}
                        />
                    </span>
                    <b>{filtered ? "مفيش طلبات مطابقة" : "لسه مفيش طلبات"}</b>
                    <small>
                        {filtered
                            ? "جرّب تغيّر البحث أو الفلاتر"
                            : "أول طلب يوصلك هيظهر هنا لوحده"}
                    </small>
                    {filtered && (
                        <button
                            type="button"
                            className="so-btn so-ghost"
                            onClick={() => {
                                setSearch("");
                                set({
                                    q: "",
                                    status: "",
                                    type: "",
                                    from: "",
                                    to: "",
                                });
                            }}
                        >
                            مسح الفلاتر
                        </button>
                    )}
                </div>
            ) : table ? (
                <div className="so-table">
                    <table>
                        <thead>
                            <tr>
                                <th>الطلب</th>
                                <th>العميل</th>
                                <th>النوع</th>
                                <th>الإجمالي</th>
                                <th>الحالة</th>
                                <th>الوقت</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {res.data.map((o) => (
                                <tr
                                    key={o.id}
                                    onPointerEnter={() => prefetch(o.id)}
                                >
                                    <td>
                                        <b>#{o.order_number}</b>
                                    </td>
                                    <td>
                                        {o.name}
                                        <small dir="ltr">{o.phone}</small>
                                    </td>
                                    <td>{TYPES[o.type]}</td>
                                    <td>
                                        <b>
                                            {money(o.total_amount, o.currency)}
                                        </b>
                                    </td>
                                    <td>
                                        <Badge s={o.status} />
                                    </td>
                                    <td>
                                        <small>{date(o.created_at)}</small>
                                    </td>
                                    <td>
                                        <div className="so-actions">
                                            {actions(o)}
                                            <button
                                                type="button"
                                                className="so-btn so-ghost"
                                                onClick={() => show(o)}
                                            >
                                                عرض
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="so-grid">
                    {res.data.map((o) => (
                        <article
                            key={o.id}
                            className="so-card"
                            style={tint(o.status)}
                            onPointerEnter={() => prefetch(o.id)}
                        >
                            <div className="so-row">
                                <b className="so-no">#{o.order_number}</b>
                                <Badge s={o.status} />
                            </div>
                            <button
                                type="button"
                                className="so-who"
                                onClick={() => show(o)}
                            >
                                <span className="so-av">
                                    {o.name?.charAt(0)}
                                </span>
                                <span>
                                    <b>{o.name}</b>
                                    <small>
                                        {TYPES[o.type]} · {date(o.created_at)}
                                    </small>
                                </span>
                                <Icon d="M15 6l-6 6 6 6" />
                            </button>
                            <div className="so-row">
                                <span className="so-total">
                                    {money(o.total_amount, o.currency)}
                                </span>
                                <span
                                    className={`so-pay ${o.payment_status === "paid" ? "yes" : ""}`}
                                >
                                    {o.payment_status === "paid"
                                        ? "مدفوع"
                                        : "غير مدفوع"}
                                </span>
                            </div>
                            <Progress o={o} />
                            {o.next.length > 0 && (
                                <div className="so-actions">{actions(o)}</div>
                            )}
                        </article>
                    ))}
                </div>
            )}

            {res && !loading && (
                <div className="so-foot">
                    <small>{res.meta.total} طلب</small>
                    <Pager
                        meta={res.meta}
                        go={(page) => setF((x) => ({ ...x, page }))}
                    />
                    <Segmented
                        label="عدد الصفوف"
                        value={String(f.per_page)}
                        onChange={(v) => set({ per_page: Number(v) })}
                        options={[
                            ["10", "10"],
                            ["25", "25"],
                            ["50", "50"],
                        ]}
                    />
                </div>
            )}

            {/* تفاصيل الطلب */}
            <dialog
                ref={drawer}
                className="so-drawer"
                aria-label="تفاصيل الطلب"
                onClick={(e) => {
                    if (e.target === e.currentTarget) drawer.current?.close();
                }}
                onClose={(e) => {
                    if (e.target !== drawer.current) return;
                    openId.current = null;
                    setOpenRow(null);
                    setDetail(null);
                }}
            >
                {openRow && (
                    <div className="so-panel">
                        <div className="so-head">
                            <div>
                                <h2>
                                    طلب{" "}
                                    <bdi dir="ltr">#{openRow.order_number}</bdi>
                                </h2>
                                <small>{date(openRow.created_at)}</small>
                            </div>
                            <button
                                type="button"
                                className="so-btn so-more"
                                aria-label="إغلاق"
                                onClick={() => drawer.current?.close()}
                            >
                                <Icon d="M6 6l12 12M18 6L6 18" />
                            </button>
                        </div>
                        <div className="so-body">
                            <div className="so-chips">
                                <Badge s={openRow.status} />
                                <span className="so-pay">
                                    {TYPES[openRow.type]}
                                </span>
                            </div>
                            <Progress o={openRow} />
                            <div className="so-box so-row">
                                <div>
                                    <b>{openRow.name}</b>
                                    <small dir="ltr">{openRow.phone}</small>
                                </div>
                                <div className="so-contact">
                                    <Contact phone={openRow.phone} />
                                </div>
                            </div>
                            {!detail ? (
                                <>
                                    {[80, 150, 110].map((h) => (
                                        <div
                                            key={h}
                                            className="so-sk"
                                            style={{ height: h, flexShrink: 0 }}
                                        />
                                    ))}
                                </>
                            ) : (
                                <>
                                    {(detail.delivery_address ||
                                        detail.table_number ||
                                        detail.customer_notes) && (
                                        <div className="so-box">
                                            {detail.delivery_address && (
                                                <p>
                                                    📍{" "}
                                                    {Object.values(
                                                        detail.delivery_address,
                                                    )
                                                        .filter(Boolean)
                                                        .join("، ")}
                                                </p>
                                            )}
                                            {detail.table_number && (
                                                <p>
                                                    🍽️ ترابيزة{" "}
                                                    {detail.table_number}
                                                </p>
                                            )}
                                            {detail.customer_notes && (
                                                <p>
                                                    📝 {detail.customer_notes}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    <div className="so-box">
                                        {detail.items.map((i) => (
                                            <div className="so-item" key={i.id}>
                                                <em>{i.quantity}×</em>
                                                <div>
                                                    <b>
                                                        {i.product_name}{" "}
                                                        {i.variant_name}
                                                    </b>
                                                    <small>
                                                        {[
                                                            ...i.options.map(
                                                                (x) =>
                                                                    x.option_name,
                                                            ),
                                                            i.notes,
                                                        ]
                                                            .filter(Boolean)
                                                            .join("، ")}
                                                    </small>
                                                </div>
                                                <span>
                                                    {money(
                                                        i.line_total,
                                                        detail.currency,
                                                    )}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="so-box">
                                        {(
                                            [
                                                ["المجموع", detail.subtotal],
                                                [
                                                    "الخصم",
                                                    detail.discount_amount,
                                                ],
                                                [
                                                    "التوصيل",
                                                    detail.delivery_fee,
                                                ],
                                                ["الضريبة", detail.tax_amount],
                                                ["إكرامية", detail.tip_amount],
                                            ] as const
                                        )
                                            .filter(([, v]) => Number(v) > 0)
                                            .map(([l, v]) => (
                                                <div
                                                    className="so-row so-line"
                                                    key={l}
                                                >
                                                    <span>{l}</span>
                                                    <span>
                                                        {money(
                                                            v,
                                                            detail.currency,
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        <div className="so-row so-line so-sum">
                                            <span>الإجمالي</span>
                                            <span>
                                                {money(
                                                    detail.total_amount,
                                                    detail.currency,
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                    {detail.cancellation_reason && (
                                        <div className="so-error">
                                            سبب الإلغاء:{" "}
                                            {detail.cancellation_reason}
                                        </div>
                                    )}
                                    <h3>سجل الحالة</h3>
                                    <ol className="so-timeline">
                                        {detail.history.map((h, i) => (
                                            <li
                                                key={i}
                                                style={tint(h.to_status)}
                                            >
                                                <b>
                                                    {ST[h.to_status]?.label ??
                                                        h.to_status}
                                                </b>
                                                <small>
                                                    {[
                                                        date(h.created_at),
                                                        h.by,
                                                        h.note,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" · ")}
                                                </small>
                                            </li>
                                        ))}
                                    </ol>
                                </>
                            )}
                        </div>
                        {openRow.next.length > 0 && (
                            <div className="so-actions so-panel-foot">
                                {actions(openRow)}
                            </div>
                        )}
                    </div>
                )}
                {openRow && !ask && toastStack}
            </dialog>

            {/* تأكيد / اختيار الحالة */}
            <dialog
                ref={sheet}
                className="so-sheet"
                aria-label="تغيير حالة الطلب"
                onClick={(e) => {
                    if (e.target === e.currentTarget) sheet.current?.close();
                }}
                onClose={() => setAsk(null)}
            >
                {ask && (
                    <div className="so-sheet-in">
                        <h2>
                            {ask.to ? ST[ask.to].action : "غيّر الحالة"}{" "}
                            <small>#{ask.order.order_number}</small>
                        </h2>
                        {!ask.to ? (
                            <div className="so-options">
                                {ask.order.next.map((s) => (
                                    <button
                                        type="button"
                                        key={s}
                                        style={tint(s)}
                                        onClick={() => {
                                            if (
                                                NEGATIVE.includes(s) ||
                                                s === "completed"
                                            ) {
                                                setNote("");
                                                setAsk({
                                                    order: ask.order,
                                                    to: s,
                                                });
                                            } else {
                                                sheet.current?.close();
                                                void apply(ask.order, s, null);
                                            }
                                        }}
                                    >
                                        <span>
                                            <Icon d={ST[s].icon} />
                                        </span>
                                        {ST[s].action}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <>
                                {NEGATIVE.includes(ask.to) ? (
                                    <textarea
                                        rows={3}
                                        maxLength={255}
                                        placeholder="السبب (اختياري)"
                                        value={note}
                                        onChange={(e) =>
                                            setNote(e.target.value)
                                        }
                                    />
                                ) : (
                                    <p>متأكد إنك عايز تقفل الطلب كمكتمل؟</p>
                                )}
                                <div className="so-actions">
                                    <button
                                        type="button"
                                        className="so-btn so-main"
                                        style={tint(ask.to)}
                                        onClick={confirm}
                                    >
                                        تأكيد
                                    </button>
                                    <button
                                        type="button"
                                        className="so-btn so-ghost"
                                        onClick={() => sheet.current?.close()}
                                    >
                                        رجوع
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </dialog>

            {!openRow && !ask && toastStack}
        </div>
    );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@400;500;600;700;800&display=swap');


.so{--r-lg:20px;--r-md:14px;--r-sm:11px;--shadow:0 8px 24px -20px #000a;font-family:var(--fb);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;color:var(--ink);display:flex;flex-direction:column;gap:16px;min-width:0;width:100%;max-width:1440px;margin-inline:auto;line-height:1.6}
.so *{box-sizing:border-box}
.so h1,.so h2,.so h3,.so p{margin:0}
.so h3{font-size:14px;font-weight:700}
.so small{color:var(--mu);font-size:11.5px;font-weight:500}
.so button,.so input,.so textarea{font-family:inherit}
.so button{color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.so button:disabled{opacity:.45;cursor:wait}
.so button:focus-visible,.so input:focus-visible,.so textarea:focus-visible,.so a:focus-visible{outline:2px solid var(--or);outline-offset:2px}
.so ::selection{background:color-mix(in srgb,var(--or) 35%,transparent)}
.so .so-bar{position:fixed;inset:0 0 auto;height:3px;z-index:60;background:linear-gradient(90deg,transparent,var(--or),transparent) no-repeat;background-size:40% 100%;animation:so-load 1s linear infinite}

/* الرأس: العنوان والأدوات ثم الأرقام */
.so .so-hero{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 24px;align-items:center;padding:28px;border-radius:32px;color:#fff;background:radial-gradient(90% 130% at 100% 0%,color-mix(in srgb,var(--or) 35%,transparent),transparent 60%),var(--sb)}
.so .so-hero h1{display:flex;align-items:center;gap:12px;color:#fff;font-size:30px;font-weight:800;line-height:1.35}
.so .so-hero p{color:var(--sbm);font-size:13.5px}
.so .so-live{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:99px;background:#22c55e1f;color:#86efac;font-size:11px;font-weight:600}
.so .so-live i{width:6px;height:6px;border-radius:50%;background:#4ade80;animation:so-pulse 1.6s infinite}
.so .so-hero-tools{display:flex;align-items:center;flex-wrap:wrap;gap:16px}
.so .so-hero .so-ghost{background:#ffffff14;border-color:#ffffff1f;color:#fff}
.so .so-stats{grid-column:1/-1;display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:12px}
.so .so-stats div{padding:14px 18px;border-radius:20px;background:#ffffff0f;box-shadow:inset 0 0 0 1px #ffffff14}
.so .so-stats div:first-child{background:linear-gradient(135deg,var(--or),var(--red));box-shadow:none}
.so .so-stats b{display:block;font-size:32px;font-weight:800;line-height:1.3}
.so .so-stats small{color:var(--sbf)}

.so .so-switch{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0;background:none;border:0;font-size:12.5px;font-weight:500}
.so .so-track{display:flex;width:38px;height:22px;padding:3px;border-radius:99px;background:#98a2b366;transition:background .2s}
.so .so-track span{width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}
.so .so-switch[aria-checked=true] .so-track{background:var(--or)}
.so[dir=rtl] .so-switch[aria-checked=true] .so-track span{transform:translateX(-16px)}

.so .so-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border:1px solid transparent;border-radius:14px;font-size:13px;font-weight:600;white-space:nowrap;transition:transform .12s,filter .12s}
.so .so-btn:active:not(:disabled){transform:scale(.97)}
.so .so-btn:hover:not(:disabled){filter:brightness(.95)}
.so .so-main{flex:1;background:var(--c);color:#fff}
.so .so-ghost{background:var(--cr);border-color:var(--ln)}
.so .so-more{flex:none;width:44px;padding:0;background:var(--sd)}
.so .so-actions{display:flex;gap:8px}
.so .so-customer{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border:0;border-radius:99px;background:color-mix(in srgb,var(--or) 18%,var(--cr));color:var(--ac);font-size:13px;font-weight:700}

.so .so-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;padding:6px;background:var(--cr);border:1px solid var(--ln);border-radius:20px}
.so .so-tabs button{flex:1 0 auto;scroll-snap-align:start;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:0 14px;border:0;border-radius:14px;background:none;color:var(--mu);font-size:12.5px;font-weight:600;transition:background .15s,color .15s}
.so .so-tabs i,.so .so-badge i{width:6px;height:6px;border-radius:50%;background:var(--c)}
.so .so-tabs b{min-width:22px;padding:0 7px;border-radius:8px;background:var(--sd);color:var(--ink);font-size:11px;line-height:20px;text-align:center}
.so .so-tabs button[aria-pressed=true]{background:var(--red);color:#fff}

.so .so-filters{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.so .so-search{flex:1 1 280px;display:flex;align-items:center;gap:10px;margin:0;padding:0 16px;border:1px solid var(--ln);border-radius:var(--r-md);background:var(--cr);color:var(--mu)}
.so .so-search:focus-within{border-color:var(--or);box-shadow:0 0 0 4px color-mix(in srgb,var(--or) 14%,transparent)}
.so .so-search input{flex:1;min-width:0;height:46px;border:0;outline:0;background:none;color:var(--ink);font-size:13.5px}
.so .so-seg{display:flex;gap:2px;padding:4px;border-radius:var(--r-md);background:var(--sd)}
.so .so-seg button{min-height:40px;padding:0 14px;border:0;border-radius:var(--r-sm);background:none;color:var(--mu);font-size:12.5px;font-weight:600;white-space:nowrap}
.so .so-seg button[aria-pressed=true]{background:var(--cr);color:var(--ink);box-shadow:0 2px 6px #10182817}
.so .so-dates{display:flex;gap:8px}
.so .so-dates input,.so textarea{min-width:0;height:48px;padding:0 12px;border:1px solid var(--ln);border-radius:var(--r-md);background:var(--cr);color:var(--ink);font-size:12.5px}

/* الكروت */
.so .so-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:16px}
.so .so-card{display:flex;flex-direction:column;gap:16px;padding:20px;border:1px solid var(--ln);border-radius:var(--r-lg);background:linear-gradient(180deg,color-mix(in srgb,var(--c,#64748b) 6%,var(--cr)),var(--cr) 96px);box-shadow:var(--shadow);transition:border-color .2s,box-shadow .2s}
.so .so-card:hover{border-color:color-mix(in srgb,var(--c) 40%,var(--cr));box-shadow:0 20px 36px -24px var(--c)}
.so .so-row{display:flex;justify-content:space-between;align-items:center;gap:12px}
.so .so-no{direction:ltr;font-size:15px;font-weight:700}
.so .so-badge,.so .so-pay{display:inline-flex;align-items:center;gap:6px;padding:3px 11px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
.so .so-badge{color:color-mix(in srgb,var(--c) 65%,var(--ink));background:color-mix(in srgb,var(--c) 12%,var(--cr))}
.so .so-pay{background:var(--sd);color:var(--mu)}
.so .so-pay.yes{background:color-mix(in srgb,var(--ok) 16%,var(--cr));color:var(--ok)}
.so .so-who{display:flex;align-items:center;gap:12px;width:100%;padding:0;border:0;background:none;text-align:start}
.so .so-who>span:nth-child(2){display:flex;flex-direction:column;flex:1;min-width:0}
.so .so-who b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:600}
.so .so-av{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:50%;background:color-mix(in srgb,var(--or) 18%,var(--cr));color:var(--ac);font-size:18px;font-weight:700}
.so .so-total{font-size:24px;font-weight:800}
.so .so-progress{display:flex;flex-shrink:0;gap:4px}
.so .so-progress span{flex:1;height:4px;border-radius:99px;background:var(--ln);transition:background .3s}
.so .so-progress span.on{background:var(--c)}
.so .so-card .so-actions{margin-top:auto}

.so .so-table{overflow:auto;border:1px solid var(--ln);border-radius:var(--r-lg);background:var(--cr);box-shadow:var(--shadow)}
.so .so-table table{width:100%;border-collapse:collapse;font-size:13px}
.so .so-table th{padding:14px 18px;background:var(--sd);color:var(--mu);font-size:11.5px;font-weight:600;text-align:start;white-space:nowrap}
.so .so-table td{padding:14px 18px;border-top:1px solid var(--ln);vertical-align:middle}
.so .so-table td small{display:block;text-align:start}
.so .so-table tbody tr:hover{background:color-mix(in srgb,var(--sd) 50%,transparent)}
.so .so-table .so-actions{justify-content:flex-end}
.so .so-table .so-main{flex:none}

.so .so-sk{border-radius:10px;background:linear-gradient(100deg,var(--sd) 30%,var(--ln) 50%,var(--sd) 70%);background-size:300% 100%;animation:so-shine 1.1s linear infinite}
.so .so-sk-list{display:flex;flex-direction:column;gap:8px}
.so .so-sk-row{height:64px;border-radius:var(--r-md)}
.so .so-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:64px 20px;border-radius:var(--r-lg);background:var(--cr);text-align:center;box-shadow:var(--shadow)}
.so .so-empty>span{display:grid;place-items:center;width:80px;height:80px;border-radius:50%;background:var(--sd);color:var(--or)}
.so .so-empty b{font-size:16px}
.so .so-error{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-radius:var(--r-md);background:color-mix(in srgb,var(--bad) 14%,var(--cr));color:var(--bad);font-size:13px}
.so .so-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.so .pgr{display:flex;align-items:center;gap:6px;margin:0}
.so .pgr button{min-width:40px;height:40px;border:1px solid var(--ln);border-radius:var(--r-sm);background:var(--cr);font-weight:600}
.so .pgr button.on{border-color:var(--red);background:var(--red);color:#fff}

/* النوافذ */
.so dialog{overflow:hidden;margin:auto;padding:0;border:0;background:var(--cr);color:var(--ink)}
.so dialog::backdrop{background:#10182873;backdrop-filter:blur(6px)}
.so dialog.so-drawer{width:min(500px,calc(100vw - 24px));max-width:none;height:calc(100dvh - 24px);max-height:none;margin:12px;margin-inline-start:auto;border-radius:28px}
.so dialog.so-drawer[open]{animation:so-slide .24s ease-out}
.so .so-panel{display:flex;flex-direction:column;height:100%}
.so .so-head{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;border-bottom:1px solid var(--ln)}
.so .so-head h2{font-size:18px;font-weight:700}
.so .so-body{display:flex;flex:1;flex-direction:column;gap:14px;overflow:auto;overscroll-behavior:contain;padding:20px}
.so .so-chips{display:flex;gap:8px}
.so .so-box{display:flex;flex-direction:column;flex-shrink:0;gap:10px;padding:16px;border-radius:20px;background:var(--sd);font-size:13px}
.so .so-box.so-row{flex-direction:row}
.so .so-box small{display:block;text-align:start}
.so .so-contact{display:flex;gap:8px}
.so .so-contact a{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border:1px solid var(--ln);border-radius:var(--r-sm);background:var(--cr);color:var(--ink);font-size:12.5px;font-weight:600;text-decoration:none}
.so .so-contact a.ok{border-color:var(--ok);background:var(--ok);color:#fff}
.so .so-item{display:flex;align-items:flex-start;gap:12px}
.so .so-item em{display:grid;place-items:center;min-width:34px;height:30px;border-radius:10px;background:var(--cr);font-style:normal;font-weight:700}
.so .so-item div{flex:1;min-width:0}
.so .so-item>span{font-weight:700;white-space:nowrap}
.so .so-line{font-size:13px}
.so .so-sum{padding-top:12px;border-top:1px dashed var(--ln);font-size:17px;font-weight:800}
.so .so-timeline{margin:0;padding:0;list-style:none}
.so .so-timeline li{position:relative;padding-block:0 18px;padding-inline:26px 0}
.so .so-timeline li::before{content:"";position:absolute;inset-inline-start:0;top:5px;width:12px;height:12px;border:3px solid color-mix(in srgb,var(--c) 25%,var(--cr));border-radius:50%;background:var(--c);background-clip:padding-box}
.so .so-timeline li:not(:last-child)::after{content:"";position:absolute;inset-inline-start:5px;top:21px;bottom:2px;width:2px;border-radius:2px;background:var(--ln)}
.so .so-timeline small{display:block}
.so .so-panel-foot{padding:14px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--ln)}
.so dialog.so-sheet{width:min(420px,calc(100vw - 24px));max-width:none;border-radius:28px}
.so dialog.so-sheet[open]{animation:so-in .2s ease-out}
.so .so-sheet-in{display:flex;flex-direction:column;gap:16px;padding:24px}
.so .so-sheet h2{display:flex;justify-content:space-between;align-items:center;font-size:17px}
.so .so-options{display:flex;flex-direction:column;gap:8px}
.so .so-options button{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--ln);border-radius:var(--r-md);background:var(--cr);font-size:13.5px;font-weight:600}
.so .so-options button:hover{background:var(--sd)}
.so .so-options span{display:grid;place-items:center;width:40px;height:40px;border-radius:var(--r-sm);background:color-mix(in srgb,var(--c) 18%,var(--cr));color:color-mix(in srgb,var(--c) 65%,var(--ink))}
.so textarea{width:100%;height:auto;padding:12px;resize:vertical}

.so .so-toasts{position:fixed;inset-inline:12px;bottom:20px;z-index:70;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
.so .so-toast{display:flex;align-items:center;gap:10px;max-width:100%;padding:12px 18px;border-radius:99px;background:var(--h);color:var(--cr);font-size:13px;font-weight:600;box-shadow:0 16px 32px -14px #0008;animation:so-in .22s ease-out}
.so .so-toast.ok svg{color:#4ade80}
.so .so-toast.bad{background:var(--red);color:#fff}
.so .so-toast.info svg{color:#fbbf24}
.so .so-spin{display:inline-flex;animation:so-turn .8s linear infinite}

.so .so-panel,.so .so-sheet-in{width:100%;min-width:0}
.so .so-sheet-in{overflow:auto}
.so .so-contact a.ok{color:var(--cr)}
@media (max-width:1023px){.so .so-toasts{bottom:96px}}

@keyframes so-in{from{opacity:0;transform:translateY(12px)}}
@keyframes so-slide{from{opacity:0;transform:translateX(-32px)}}
@keyframes so-shine{from{background-position:150% 0}to{background-position:-150% 0}}
@keyframes so-load{from{background-position:-100% 0}to{background-position:200% 0}}
@keyframes so-pulse{50%{opacity:.3}}
@keyframes so-turn{to{transform:rotate(360deg)}}

@media (min-width:1100px){
  .so .so-hero{grid-template-columns:minmax(0,1fr) minmax(480px,1.1fr)}
  .so .so-hero-tools{grid-column:1/-1;grid-row:2;padding-top:12px;border-top:1px solid #ffffff14}
  .so .so-hero-tools .so-ghost{margin-inline-start:auto}
  .so .so-stats{grid-column:2;grid-row:1}
}
@media (max-width:640px){
  .so{gap:12px}
  .so .so-hero{grid-template-columns:1fr;gap:14px;padding:20px 16px 16px;border-radius:28px}
  .so .so-hero h1{justify-content:space-between;font-size:24px}
  .so .so-hero p{font-size:12px}
  .so .so-hero-tools{justify-content:space-between;gap:8px}
  .so .so-hero .so-ghost{width:100%}
  .so .so-stats{gap:8px}
  .so .so-stats div{padding:10px 12px;border-radius:18px}
  .so .so-stats b{font-size:24px}
  .so .so-stats small{font-size:10.5px}
  .so .so-tabs{margin-inline:-4px}
  .so .so-filters{flex-direction:column;align-items:stretch}
  .so .so-search{flex:none}
  .so .so-search input,.so textarea{font-size:16px}
  .so .so-seg button{flex:1}
  .so .so-dates input{flex:1;width:0}
  .so .so-card{gap:14px;padding:16px}
  .so .so-actions .so-btn{min-height:48px}
  .so .so-actions .so-more{width:48px}
  .so .so-foot{justify-content:center}
  .so dialog.so-drawer,.so dialog.so-sheet{width:100vw;margin:auto 0 0;border-radius:28px 28px 0 0}
  .so dialog.so-drawer{height:93dvh}
  .so dialog.so-drawer[open]{animation:so-in .24s ease-out}
  .so dialog.so-drawer .so-head,.so .so-sheet-in{position:relative;padding-top:26px}
  .so dialog.so-drawer .so-head::before,.so .so-sheet-in::before{content:"";position:absolute;top:10px;left:calc(50% - 22px);width:44px;height:5px;border-radius:99px;background:var(--ln)}
  .so .so-sheet-in{padding-bottom:calc(20px + env(safe-area-inset-bottom))}
  .so .so-toasts{top:12px;bottom:auto!important}
}
@media (prefers-reduced-motion:reduce){.so *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}}
`;
