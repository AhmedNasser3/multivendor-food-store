import { useEffect, useMemo } from "react";
import { useStoreProfile, type Field } from "../../hooks/useStoreProfile";

type State = ReturnType<typeof useStoreProfile>;

function usePreview(file: File | null) {
    const url = useMemo(
        () => (file ? URL.createObjectURL(file) : null),
        [file],
    );
    useEffect(
        () => () => {
            if (url) URL.revokeObjectURL(url);
        },
        [url],
    );
    return url;
}

/* نفس ستايل صفحة مواعيد وتشغيل المتجر */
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
.so .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:0 12px}
.so textarea.f{resize:vertical;min-height:96px}
.so .f[readonly]{background:var(--sd);cursor:not-allowed}
.so .f.invalid{border-color:var(--bad)}
.so small{display:block;margin-top:4px;font-size:12.5px}
.so .cover{height:180px;display:flex;align-items:flex-end;justify-content:flex-end;gap:8px;padding:12px;border:1px dashed var(--ln);border-radius:18px;background:var(--sd) center/cover no-repeat}
.so .cover .btn.o{background:var(--cr)}
.so .brand{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:14px}
.so .logo{width:104px;height:104px;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;text-align:center;font-size:13px;color:var(--mu);border:1.5px dashed var(--ln);border-radius:20px;background:var(--bg);cursor:pointer}
.so .logo:hover{border-color:var(--or)}.so .logo.invalid{border-color:var(--bad)}
.so .logo img{width:100%;height:100%;object-fit:cover}
.so .brand>div{flex:1;min-width:180px}
.so .tw table.gt{min-width:0}
.so .pic{display:block;width:72px;height:54px;object-fit:cover;border-radius:10px;background:var(--sd)}
.so .fname{min-width:76px;max-width:220px;overflow-wrap:anywhere}
@media(max-width:480px){.so .gt th,.so .gt td{padding:8px 6px}.so .pic{width:48px;height:40px}.so .fname{min-width:64px;font-size:13px}}
`;

function GalleryRow({
    src,
    name,
    isNew,
    onRemove,
}: {
    src: string | null;
    name: string;
    isNew?: boolean;
    onRemove: () => void;
}) {
    return (
        <tr>
            <td>{src && <img className="pic" src={src} alt="" />}</td>
            <td className="fname" dir="auto">
                {name}
            </td>
            <td>
                <span
                    className="badge"
                    style={{
                        ["--c" as string]: isNew ? "var(--or)" : "var(--ok)",
                    }}
                >
                    {isNew ? "لم تُحفظ بعد" : "محفوظة"}
                </span>
            </td>
            <td className="ac">
                <button type="button" className="btn s" onClick={onRemove}>
                    حذف
                </button>
            </td>
        </tr>
    );
}

function NewFileRow({ file, onRemove }: { file: File; onRemove: () => void }) {
    const url = usePreview(file);
    return <GalleryRow src={url} name={file.name} isNew onRemove={onRemove} />;
}

const FIELDS: [Field, string, string?][] = [
    ["phone", "رقم الجوال *", "tel"],
    ["phone2", "رقم إضافي", "tel"],
    ["whatsapp", "واتساب", "tel"],
    ["email", "البريد الإلكتروني", "email"],
    ["city", "المدينة *"],
    ["area", "الحي / المنطقة"],
    ["address_line", "العنوان بالتفصيل"],
];

export default function StoreProfileForm({ s }: { s: State }) {
    const p = s.profile!;
    const logoNew = usePreview(s.logo);
    const coverNew = usePreview(s.cover);
    const logo = logoNew ?? p.logo_url;
    const cover = coverNew ?? (s.removeCover ? null : p.cover_url);
    const saved = p.gallery.filter((g) => !s.removed.includes(g.id));
    const room = 8 - saved.length - s.gallery.length;
    const galleryError = Object.entries(s.errors).find(([k]) =>
        k.startsWith("gallery"),
    )?.[1];
    const error = (key: string) =>
        s.errors[key] && <small className="sp-err">{s.errors[key]}</small>;

    const picker = (onPick: (files: File[]) => void, multiple = false) => (
        <input
            type="file"
            hidden
            multiple={multiple}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
                onPick(Array.from(e.target.files ?? []));
                e.target.value = "";
            }}
        />
    );

    return (
        <form
            className="so"
            dir="rtl"
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                s.save();
            }}
        >
            <style>{CSS}</style>

            <header className="ph">
                <h1>بيانات المتجر</h1>
                <p className="hint">
                    اللوجو إلزامي. كل صورة بحد أقصى 2 ميجا (JPG أو PNG أو WEBP).
                </p>
            </header>

            <section className="card">
                <h3>الخلفية واللوجو</h3>
                <div
                    className="cover"
                    style={
                        cover
                            ? { backgroundImage: `url("${cover}")` }
                            : undefined
                    }
                >
                    <label className="btn o s">
                        {cover ? "تغيير الخلفية" : "إضافة خلفية (اختياري)"}
                        {picker(([f]) => {
                            s.setCover(f ?? null);
                            s.setRemoveCover(false);
                        })}
                    </label>
                    {cover && (
                        <button
                            type="button"
                            className="btn s"
                            onClick={() => {
                                s.setCover(null);
                                s.setRemoveCover(true);
                            }}
                        >
                            حذف
                        </button>
                    )}
                </div>
                <div className="brand">
                    <label className={`logo ${s.errors.logo ? "invalid" : ""}`}>
                        {logo ? (
                            <img src={logo} alt="لوجو المطعم" />
                        ) : (
                            <span>ارفع اللوجو *</span>
                        )}
                        {picker(([f]) => s.setLogo(f ?? null))}
                    </label>
                    <div>
                        <b>لوجو المطعم *</b>
                        <p className="hint">
                            اضغط على المربع لرفع اللوجو أو تغييره.
                        </p>
                        <div className="err">
                            {error("logo")} {error("cover")}
                        </div>
                    </div>
                </div>
            </section>

            <section className="card">
                <h3>المعلومات الأساسية</h3>
                <label className="fl">
                    🔒 اسم المطعم
                    <input
                        className="f"
                        value={p.name}
                        readOnly
                        aria-readonly="true"
                    />
                    <small className="hint">
                        يرجى التحدث مع الدعم لتغيير الاسم.
                    </small>
                </label>
                <div className="g2">
                    {FIELDS.map(([key, label, type]) => (
                        <label className="fl" key={key}>
                            {label}
                            <input
                                className={`f ${s.errors[key] ? "invalid" : ""}`}
                                type={type ?? "text"}
                                dir={type ? "ltr" : undefined}
                                value={s.form[key] ?? ""}
                                onChange={(e) =>
                                    s.setField(key, e.target.value)
                                }
                            />
                            <span className="err">{error(key)}</span>
                        </label>
                    ))}
                </div>
                <label className="fl">
                    وصف المطعم
                    <textarea
                        className="f"
                        rows={3}
                        maxLength={1000}
                        value={s.form.description ?? ""}
                        onChange={(e) =>
                            s.setField("description", e.target.value)
                        }
                    />
                    <span className="err">{error("description")}</span>
                </label>
            </section>

            <section className="card">
                <h3>صور المطعم (اختياري)</h3>
                {saved.length + s.gallery.length === 0 ? (
                    <div className="empty">لا توجد صور مضافة.</div>
                ) : (
                    <div className="tw">
                        <table className="gt">
                            <thead>
                                <tr>
                                    <th>الصورة</th>
                                    <th>الاسم</th>
                                    <th>الحالة</th>
                                    <th className="ac" />
                                </tr>
                            </thead>
                            <tbody>
                                {saved.map((g, i) => (
                                    <GalleryRow
                                        key={g.id}
                                        src={g.url}
                                        name={`صورة ${i + 1}`}
                                        onRemove={() =>
                                            s.setRemoved([...s.removed, g.id])
                                        }
                                    />
                                ))}
                                {s.gallery.map((file, i) => (
                                    <NewFileRow
                                        key={`${file.name}-${file.lastModified}-${i}`}
                                        file={file}
                                        onRemove={() =>
                                            s.setGallery(
                                                s.gallery.filter(
                                                    (_, j) => j !== i,
                                                ),
                                            )
                                        }
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {room > 0 && (
                    <label className="btn o">
                        + إضافة صور
                        {picker(
                            (files) =>
                                s.setGallery([
                                    ...s.gallery,
                                    ...files.slice(0, room),
                                ]),
                            true,
                        )}
                    </label>
                )}
                {galleryError && <small className="err">{galleryError}</small>}
            </section>

            <div className="save">
                <button type="submit" className="btn" disabled={s.saving}>
                    {s.saving ? "جاري الحفظ…" : "حفظ التغييرات"}
                </button>
            </div>
        </form>
    );
}
