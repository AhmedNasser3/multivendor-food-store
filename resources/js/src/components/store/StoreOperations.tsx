import { useState } from "react";
import {
    useStoreOperations,
    type Day,
    type Operations,
} from "../../hooks/useStoreOperations";

const DAYS = [
    "الأحد",
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
];
const newDay = (): Day => ({
    off: false,
    all: false,
    periods: [{ from: "09:00", to: "23:00" }],
});

const DARK =
    "--bg:#0F0806;--cr:#1B100A;--sd:#2A190F;--ln:#3D2618;--h:#FFEBD2;--ink:#FFF3E6;--mu:#CBAA8E;--red:#D9361F;--ok:#4ADE80;--bad:#FF7A66;color-scheme:dark";

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap");
.so{--bg:#FAF4EC;--cr:#FFF;--sd:#FFF0D6;--ln:#EFDFCB;--h:#3B1A08;--ink:#2E1608;--mu:#7A5A46;--red:#C92A16;--or:#F26A1B;--ye:#FFC21A;--ok:#14803F;--bad:#C92A16;
  color:var(--ink);background:var(--bg);font:400 14.5px/1.65 'IBM Plex Sans Arabic',Tahoma,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;padding:22px 16px 40px;display:flex;flex-direction:column;gap:14px}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .so{${DARK}}}
:root[data-theme="dark"] .so{${DARK}}
.so *{box-sizing:border-box}
.so h1,.so h3,.so p{margin:0}.so h1,.so h3{color:var(--h);line-height:1.4}.so h1{font-size:22px}.so h3{font-size:15px;margin-bottom:10px}
.so .ph{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}.so .ph p{width:100%}
.so .badge{border-radius:99px;padding:2px 12px;font-size:12.5px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.so .hint{font-size:12.5px;color:var(--mu)}
.so .card{background:var(--cr);border:1px solid var(--ln);border-radius:20px;padding:16px 18px;margin:0;min-width:0}
.so .f{display:block;width:100%;min-height:44px;margin:0;border:1.5px solid var(--ln);border-radius:13px;padding:8px 14px;background:var(--bg);color:var(--ink);font:inherit;outline:none}
.so .f:focus{border-color:var(--or)}.so .num{width:96px}
.so :focus-visible{outline:2px solid var(--or);outline-offset:2px}
.so .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:42px;margin:0;padding:0 18px;border:0;border-radius:13px;background:var(--red);color:#fff;font:600 14.5px 'IBM Plex Sans Arabic',Tahoma,sans-serif;white-space:nowrap;cursor:pointer}
.so .btn:hover{filter:brightness(1.07)}.so .btn:disabled{opacity:.6;cursor:wait}
.so .btn.o{background:none;border:1.5px solid var(--ln);color:var(--h)}.so .btn.o:hover{background:var(--sd)}
.so .btn.s{min-height:34px;padding:0 12px;font-size:13px;border-radius:10px}
.so .tw{overflow-x:auto;border:1px solid var(--ln);border-radius:18px;background:var(--cr);margin-bottom:12px}
.so table{width:100%;min-width:720px;border-collapse:collapse;font-size:14px}
.so th{text-align:start;font-size:12.5px;color:var(--mu);font-weight:600;padding:10px 14px;background:var(--sd);white-space:nowrap}
.so td{padding:11px 14px;border-top:1px solid var(--ln);vertical-align:middle}
.so tbody tr:hover td{background:color-mix(in srgb,var(--sd) 40%,transparent)}
.so .ac{text-align:end;white-space:nowrap}
.so .line{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.so .line .f{width:auto}.so .line .f.num{width:96px}
.so .empty{text-align:center;color:var(--mu);padding:28px 12px;border:1px dashed var(--ln);border-radius:18px;margin-bottom:12px}
.so .sw-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--ln);cursor:pointer}
.so .sw{position:relative;display:inline-block;width:42px;height:24px;flex:none;vertical-align:middle}
.so .sw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;z-index:1}
.so .sw i{position:absolute;inset:0;border-radius:99px;background:var(--ln)}
.so .sw i::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:inset-inline-start .15s}
.so .sw input:checked+i{background:var(--red)}.so .sw input:checked+i::after{inset-inline-start:21px}
.so .sw input:focus-visible+i{outline:2px solid var(--or);outline-offset:2px}
.so .g4{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0 12px}
.so .fl{display:block;font-size:13px;color:var(--mu);margin-top:12px}.so .fl .f{margin-top:5px}
.so .gen{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:14px}.so .gen .fl{margin:0;flex:1;min-width:110px}
.so .err{color:var(--bad)}
.so .save{position:sticky;bottom:env(safe-area-inset-bottom,0px);z-index:5;display:flex;justify-content:flex-end;align-items:center;gap:12px;padding:12px 18px;background:var(--cr);border:1px solid var(--ln);border-radius:20px}
`;

function Switch({
    label,
    value,
    onChange,
}: {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <span className="sw">
            <input
                type="checkbox"
                aria-label={label}
                checked={value}
                onChange={(e) => onChange(e.target.checked)}
            />
            <i />
        </span>
    );
}

function SwitchRow(props: {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <label className="sw-row">
            <span>{props.label}</span>
            <Switch {...props} />
        </label>
    );
}

/* ثلاث خلايا مشتركة: إجازة، 24 ساعة، الفترات */
function DayCells({
    name,
    day,
    onChange,
}: {
    name: string;
    day: Day;
    onChange: (d: Day) => void;
}) {
    const set = (i: number, key: "from" | "to", v: string) =>
        onChange({
            ...day,
            periods: day.periods.map((p, j) =>
                j === i ? { ...p, [key]: v } : p,
            ),
        });

    return (
        <>
            <td>
                <Switch
                    label={`إجازة ${name}`}
                    value={day.off}
                    onChange={(off) => onChange({ ...day, off })}
                />
            </td>
            <td>
                {day.off ? (
                    "—"
                ) : (
                    <Switch
                        label={`24 ساعة ${name}`}
                        value={day.all}
                        onChange={(all) => onChange({ ...day, all })}
                    />
                )}
            </td>
            <td>
                {day.off ? (
                    <span
                        className="badge"
                        style={{ ["--c" as string]: "var(--bad)" }}
                    >
                        إجازة
                    </span>
                ) : day.all ? (
                    <span
                        className="badge"
                        style={{ ["--c" as string]: "var(--ok)" }}
                    >
                        مفتوح 24 ساعة
                    </span>
                ) : (
                    <div className="line">
                        {day.periods.map((p, i) => (
                            <span className="line" key={i}>
                                من{" "}
                                <input
                                    type="time"
                                    className="f"
                                    value={p.from}
                                    onChange={(e) =>
                                        set(i, "from", e.target.value)
                                    }
                                />
                                إلى{" "}
                                <input
                                    type="time"
                                    className="f"
                                    value={p.to}
                                    onChange={(e) =>
                                        set(i, "to", e.target.value)
                                    }
                                />
                            </span>
                        ))}
                        <button
                            type="button"
                            className="btn o s"
                            onClick={() =>
                                onChange({
                                    ...day,
                                    periods:
                                        day.periods.length > 1
                                            ? day.periods.slice(0, 1)
                                            : [
                                                  ...day.periods,
                                                  {
                                                      from: "16:00",
                                                      to: "23:00",
                                                  },
                                              ],
                                })
                            }
                        >
                            {day.periods.length > 1
                                ? "حذف الفترة التانية"
                                : "+ فترة تانية"}
                        </button>
                    </div>
                )}
            </td>
        </>
    );
}

export default function StoreOperations() {
    const { ops, update, failed, load, save, saving, errors, message } =
        useStoreOperations();
    const [gen, setGen] = useState({
        prefix: "",
        start: 1,
        count: 5,
        seats: 4,
        area: "",
    });

    if (failed)
        return (
            <div className="so" dir="rtl">
                <style>{CSS}</style>
                <div className="empty">
                    <p>تعذر تحميل المواعيد.</p>
                    <button type="button" className="btn" onClick={load}>
                        إعادة المحاولة
                    </button>
                </div>
            </div>
        );
    if (!ops)
        return (
            <div className="so" dir="rtl">
                <style>{CSS}</style>
                <p className="hint">جاري التحميل…</p>
            </div>
        );

    const { hours, exceptions, services, tables } = ops;
    const service = <K extends keyof Operations["services"]>(
        k: K,
        patch: Partial<Operations["services"][K]>,
    ) =>
        update({
            services: { ...services, [k]: { ...services[k], ...patch } },
        });
    const table = (i: number, patch: object) =>
        update({
            tables: tables.map((t, j) => (j === i ? { ...t, ...patch } : t)),
        });
    const num = (
        label: string,
        value: number | string | null,
        onChange: (v: string | null) => void,
    ) => (
        <label className="fl">
            {label}
            <input
                className="f"
                type="number"
                min={0}
                value={value ?? ""}
                onChange={(e) => onChange(e.target.value || null)}
            />
        </label>
    );

    const generate = () => {
        const used = new Set(tables.map((t) => t.label.toLowerCase()));
        const added = Array.from(
            { length: Math.min(gen.count, 200 - tables.length) },
            (_, i) => ({
                label: `${gen.prefix}${gen.start + i}`,
                seats: gen.seats,
                area: gen.area || null,
                is_active: true,
            }),
        ).filter((t) => !used.has(t.label.toLowerCase()));
        update({ tables: [...tables, ...added] });
    };

    return (
        <form
            className="so"
            dir="rtl"
            onSubmit={(e) => {
                e.preventDefault();
                save();
            }}
        >
            <style>{CSS}</style>

            <header className="ph">
                <h1>مواعيد وتشغيل المتجر</h1>
                <span
                    className="badge"
                    style={{
                        ["--c" as string]: ops.is_open_now
                            ? "var(--ok)"
                            : "var(--bad)",
                    }}
                >
                    {ops.is_open_now ? "مفتوح الآن" : "مغلق الآن"}
                </span>
                <p className="hint">الحالة حسب آخر حفظ. التوقيت: الرياض.</p>
            </header>

            <section className="card">
                <SwitchRow
                    label="المتجر بيستقبل طلبات (اقفلها للإغلاق المؤقت)"
                    value={ops.open}
                    onChange={(open) => update({ open })}
                />
            </section>

            <section className="card">
                <h3>مواعيد العمل الأسبوعية</h3>
                <p className="hint">
                    لو وقت الإغلاق قبل وقت الفتح، معناها إنك بتقفل بعد نص الليل.
                </p>
                <div className="tw">
                    <table>
                        <thead>
                            <tr>
                                <th>اليوم</th>
                                <th>إجازة</th>
                                <th>24 ساعة</th>
                                <th>الفترات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {hours.map((d, i) => (
                                <tr key={i}>
                                    <td>
                                        <b>{DAYS[i]}</b>
                                    </td>
                                    <DayCells
                                        name={DAYS[i]}
                                        day={d}
                                        onChange={(v) =>
                                            update({
                                                hours: hours.map((h, j) =>
                                                    j === i ? v : h,
                                                ),
                                            })
                                        }
                                    />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <button
                    type="button"
                    className="btn o"
                    onClick={() =>
                        update({
                            hours: hours.map(() => structuredClone(hours[0])),
                        })
                    }
                >
                    طبّق مواعيد الأحد على كل الأيام
                </button>
            </section>

            <section className="card">
                <h3>إجازات وأيام خاصة</h3>
                {exceptions.length === 0 ? (
                    <div className="empty">مفيش أيام خاصة مضافة.</div>
                ) : (
                    <div className="tw">
                        <table>
                            <thead>
                                <tr>
                                    <th>التاريخ</th>
                                    <th>السبب</th>
                                    <th>إجازة</th>
                                    <th>24 ساعة</th>
                                    <th>الفترات</th>
                                    <th className="ac" />
                                </tr>
                            </thead>
                            <tbody>
                                {exceptions.map((x, i) => {
                                    const set = (patch: object) =>
                                        update({
                                            exceptions: exceptions.map(
                                                (e, j) =>
                                                    j === i
                                                        ? { ...e, ...patch }
                                                        : e,
                                            ),
                                        });
                                    return (
                                        <tr key={i}>
                                            <td>
                                                <input
                                                    type="date"
                                                    className="f"
                                                    aria-label="التاريخ"
                                                    required
                                                    value={x.date}
                                                    onChange={(e) =>
                                                        set({
                                                            date: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    className="f"
                                                    aria-label="السبب"
                                                    placeholder="العيد، صيانة…"
                                                    value={x.note ?? ""}
                                                    onChange={(e) =>
                                                        set({
                                                            note: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </td>
                                            <DayCells
                                                name={x.date}
                                                day={x}
                                                onChange={(v) => set(v)}
                                            />
                                            <td className="ac">
                                                <button
                                                    type="button"
                                                    className="btn s"
                                                    onClick={() =>
                                                        update({
                                                            exceptions:
                                                                exceptions.filter(
                                                                    (_, j) =>
                                                                        j !== i,
                                                                ),
                                                        })
                                                    }
                                                >
                                                    حذف
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                <button
                    type="button"
                    className="btn o"
                    onClick={() =>
                        update({
                            exceptions: [
                                ...exceptions,
                                { ...newDay(), off: true, date: "", note: "" },
                            ],
                        })
                    }
                >
                    + إضافة يوم
                </button>
            </section>

            <section className="card">
                <h3>طرق الطلب</h3>
                <SwitchRow
                    label="استلام من المتجر"
                    value={services.pickup.on}
                    onChange={(on) => service("pickup", { on })}
                />
                {services.pickup.on && (
                    <div className="g4">
                        {num(
                            "مدة التجهيز (دقيقة)",
                            services.pickup.eta,
                            (eta) => service("pickup", { eta }),
                        )}
                    </div>
                )}
                <SwitchRow
                    label="حجز مكان / طلب داخل المتجر"
                    value={services.dine.on}
                    onChange={(on) => service("dine", { on })}
                />
                <SwitchRow
                    label="توصيل (دليفري)"
                    value={services.delivery.on}
                    onChange={(on) => service("delivery", { on })}
                />
                {services.delivery.on && (
                    <div className="g4">
                        {num(
                            "رسوم التوصيل (ر.س)",
                            services.delivery.fee,
                            (fee) => service("delivery", { fee }),
                        )}
                        {num(
                            "الحد الأدنى للطلب (ر.س)",
                            services.delivery.min,
                            (min) => service("delivery", { min }),
                        )}
                        {num(
                            "توصيل مجاني فوق (ر.س)",
                            services.delivery.free,
                            (free) => service("delivery", { free }),
                        )}
                        {num(
                            "مدة التوصيل (دقيقة)",
                            services.delivery.eta,
                            (eta) => service("delivery", { eta }),
                        )}
                    </div>
                )}
            </section>

            {services.dine.on && (
                <section className="card">
                    <h3>الترابيزات</h3>
                    <p className="hint">
                        ولّد بالترقيم بتاعك (مثلاً البادئة VIP- أو A) أو اكتب أي
                        اسم لكل ترابيزة.
                    </p>
                    <div className="gen">
                        <label className="fl">
                            البادئة
                            <input
                                className="f"
                                value={gen.prefix}
                                onChange={(e) =>
                                    setGen({ ...gen, prefix: e.target.value })
                                }
                            />
                        </label>
                        {(
                            [
                                ["start", "من رقم"],
                                ["count", "العدد"],
                                ["seats", "الكراسي"],
                            ] as const
                        ).map(([k, l]) => (
                            <label className="fl" key={k}>
                                {l}
                                <input
                                    className="f"
                                    type="number"
                                    min={k === "start" ? 0 : 1}
                                    value={gen[k]}
                                    onChange={(e) =>
                                        setGen({
                                            ...gen,
                                            [k]: Number(e.target.value),
                                        })
                                    }
                                />
                            </label>
                        ))}
                        <label className="fl">
                            المكان
                            <input
                                className="f"
                                placeholder="داخلي / خارجي"
                                value={gen.area}
                                onChange={(e) =>
                                    setGen({ ...gen, area: e.target.value })
                                }
                            />
                        </label>
                        <button
                            type="button"
                            className="btn"
                            onClick={generate}
                        >
                            توليد
                        </button>
                    </div>
                    {tables.length === 0 ? (
                        <div className="empty">
                            مفيش ترابيزات لسه. ولّد أو ضيف واحدة.
                        </div>
                    ) : (
                        <div className="tw">
                            <table>
                                <thead>
                                    <tr>
                                        <th>الرقم / الاسم</th>
                                        <th>الكراسي</th>
                                        <th>المكان</th>
                                        <th>متاحة</th>
                                        <th className="ac" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {tables.map((t, i) => (
                                        <tr key={t.id ?? `n${i}`}>
                                            <td>
                                                <input
                                                    className="f"
                                                    aria-label="اسم أو رقم الترابيزة"
                                                    placeholder="الرقم"
                                                    maxLength={30}
                                                    value={t.label}
                                                    onChange={(e) =>
                                                        table(i, {
                                                            label: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    className="f num"
                                                    aria-label="عدد الكراسي"
                                                    type="number"
                                                    min={1}
                                                    value={t.seats}
                                                    onChange={(e) =>
                                                        table(i, {
                                                            seats: Number(
                                                                e.target.value,
                                                            ),
                                                        })
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    className="f"
                                                    aria-label="المكان"
                                                    placeholder="المكان"
                                                    value={t.area ?? ""}
                                                    onChange={(e) =>
                                                        table(i, {
                                                            area: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </td>
                                            <td>
                                                <Switch
                                                    label={`متاحة ${t.label}`}
                                                    value={t.is_active}
                                                    onChange={(is_active) =>
                                                        table(i, { is_active })
                                                    }
                                                />
                                            </td>
                                            <td className="ac">
                                                <button
                                                    type="button"
                                                    className="btn s"
                                                    onClick={() =>
                                                        update({
                                                            tables: tables.filter(
                                                                (_, j) =>
                                                                    j !== i,
                                                            ),
                                                        })
                                                    }
                                                >
                                                    حذف
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <button
                        type="button"
                        className="btn o"
                        onClick={() =>
                            update({
                                tables: [
                                    ...tables,
                                    {
                                        label: "",
                                        seats: 4,
                                        area: null,
                                        is_active: true,
                                    },
                                ],
                            })
                        }
                    >
                        + ترابيزة
                    </button>
                </section>
            )}

            {errors.map((e) => (
                <p className="err" role="alert" key={e}>
                    {e}
                </p>
            ))}
            <div className="save">
                {message && <p role="status">{message}</p>}
                <button type="submit" className="btn" disabled={saving}>
                    {saving ? "جاري الحفظ…" : "حفظ التغييرات"}
                </button>
            </div>
        </form>
    );
}
