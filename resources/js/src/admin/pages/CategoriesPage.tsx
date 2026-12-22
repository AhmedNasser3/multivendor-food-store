import {
    useEffect,
    useRef,
    useState,
    type CSSProperties,
    type FormEvent,
    type ReactNode,
} from "react";
import { useAdminLang } from "../../i18n/AdminLang";
import StoreTypeIcon, { STORE_ICONS } from "../components/StoreTypeIcon";
import { useStoreTypes } from "../hooks/useStoreTypes";
import type { StoreType, StoreTypeInput } from "../api/storeTypes";

/* ---------- أيقونات الصفحة ---------- */
const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>',
    chevU: '<path d="m6 15 6-6 6 6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
} as const;

const Icon = ({ name }: { name: keyof typeof P }) => (
    <svg
        className="ic"
        viewBox="0 0 24 24"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: P[name] }}
    />
);

type Dlg =
    | { type: "add" }
    | { type: "edit"; cat: StoreType }
    | { type: "del"; cat: StoreType }
    | null;

const errText = (e: unknown) =>
    e instanceof Error ? e.message : "حدث خطأ، حاول مرة أخرى";

export default function CategoriesPage() {
    const { t, isEn } = useAdminLang();
    const {
        items: cats,
        loading,
        error,
        reordering,
        reload,
        create,
        update,
        toggle,
        remove,
        move,
    } = useStoreTypes();

    const [dlg, setDlg] = useState<Dlg>(null);
    const [toast, setToast] = useState("");
    const timer = useRef<number>();

    const showToast = (msg: string) => {
        setToast(msg);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setToast(""), 2600);
    };
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const run = (p: Promise<unknown>) =>
        p.catch((e) => showToast(t(errText(e))));
    const label = (c: StoreType) => (isEn ? c.name_en || t(c.name) : c.name);

    const askDelete = (c: StoreType) =>
        c.stores_count > 0
            ? showToast(t("لا يمكن حذف قسم مرتبط بمتاجر"))
            : setDlg({ type: "del", cat: c });

    /** يرجّع رسالة خطأ أو undefined لو نجح */
    const save = async (input: StoreTypeInput, editing?: StoreType) => {
        if (!input.name) return t("اكتب اسم القسم");
        try {
            await (editing ? update(editing.id, input) : create(input));
            setDlg(null);
            return undefined;
        } catch (e) {
            return t(errText(e));
        }
    };

    return (
        <>
            <div className="ph">
                <h1>{t("الأقسام (أنواع النشاط)")}</h1>
                <div className="sp">
                    <button
                        className="btn"
                        onClick={() => setDlg({ type: "add" })}
                    >
                        <Icon name="plus" /> {t("قسم جديد")}
                    </button>
                </div>
                <p>{t("الأنواع التي يختار منها التاجر عند إنشاء المتجر.")}</p>
            </div>

            {loading ? (
                <div className="empty">{t("جاري التحميل...")}</div>
            ) : error ? (
                <div className="empty" role="alert">
                    {t(error)}
                    <button className="btn o" onClick={reload}>
                        {t("إعادة المحاولة")}
                    </button>
                </div>
            ) : cats.length === 0 ? (
                <div className="empty">
                    <Icon name="grid" />
                    {t("لا توجد أقسام. ابدأ بإضافة قسم جديد.")}
                </div>
            ) : (
                <div className="g g3">
                    {cats.map((c, i) => (
                        <div className="card" key={c.id}>
                            <div className="cat">
                                <span style={KI}>
                                    <StoreTypeIcon name={c.icon} />
                                </span>
                                <div>
                                    <b>{label(c)}</b>
                                    <small className="mu">
                                        {t(`${c.stores_count} متجر`)}
                                    </small>
                                </div>
                                <label className="sw" title={t("تفعيل")}>
                                    <input
                                        type="checkbox"
                                        checked={c.is_active}
                                        onChange={(e) =>
                                            run(toggle(c, e.target.checked))
                                        }
                                        aria-label={`${t("تفعيل")} ${label(c)}`}
                                    />
                                    <i />
                                </label>
                            </div>

                            <div
                                className="rowa"
                                style={{
                                    justifyContent: "flex-start",
                                    marginTop: 12,
                                }}
                            >
                                <button
                                    className="mini"
                                    onClick={() => run(move(i, -1))}
                                    disabled={reordering || i === 0}
                                    aria-label={t("أعلى")}
                                >
                                    <Icon name="chevU" />
                                </button>
                                <button
                                    className="mini"
                                    onClick={() => run(move(i, 1))}
                                    disabled={
                                        reordering || i === cats.length - 1
                                    }
                                    aria-label={t("أسفل")}
                                >
                                    <Icon name="chevD" />
                                </button>
                                <button
                                    className="mini"
                                    onClick={() =>
                                        setDlg({ type: "edit", cat: c })
                                    }
                                >
                                    <Icon name="edit" /> {t("تعديل")}
                                </button>
                                <button
                                    className="mini d"
                                    onClick={() => askDelete(c)}
                                    aria-label={`${t("حذف")} ${label(c)}`}
                                >
                                    <Icon name="trash" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {(dlg?.type === "add" || dlg?.type === "edit") && (
                <CatForm
                    key={dlg.type === "edit" ? dlg.cat.id : "new"}
                    cat={dlg.type === "edit" ? dlg.cat : undefined}
                    onSave={save}
                    onClose={() => setDlg(null)}
                />
            )}

            {dlg?.type === "del" && (
                <Dialog
                    title={
                        isEn
                            ? `Delete category “${label(dlg.cat)}”?`
                            : `حذف القسم «${dlg.cat.name}»؟`
                    }
                    okLabel={t("حذف")}
                    danger
                    onClose={() => setDlg(null)}
                    onSubmit={async () => {
                        await run(remove(dlg.cat.id));
                        setDlg(null);
                    }}
                >
                    <p>{t("لا يمكن التراجع عن الحذف.")}</p>
                </Dialog>
            )}

            {toast && (
                <div className="toast" role="status">
                    {toast}
                </div>
            )}
        </>
    );
}

const KI: CSSProperties = {
    width: 42,
    height: 42,
    borderRadius: 13,
    display: "grid",
    placeItems: "center",
    background: "var(--sd)",
    color: "var(--or)",
};

/* ---------- مودال إضافة/تعديل ---------- */
function CatForm({
    cat,
    onSave,
    onClose,
}: {
    cat?: StoreType;
    onSave: (
        input: StoreTypeInput,
        editing?: StoreType,
    ) => Promise<string | undefined>;
    onClose: () => void;
}) {
    const { t } = useAdminLang();
    const [name, setName] = useState(cat?.name ?? "");
    const [nameEn, setNameEn] = useState(cat?.name_en ?? "");
    const [icon, setIcon] = useState(cat?.icon ?? "grid");
    const [error, setError] = useState("");

    return (
        <Dialog
            title={t(cat ? "تعديل القسم" : "قسم جديد")}
            error={error}
            onClose={onClose}
            onSubmit={async () =>
                setError(
                    (await onSave(
                        {
                            name: name.trim(),
                            name_en: nameEn.trim() || null,
                            icon,
                        },
                        cat,
                    )) ?? "",
                )
            }
        >
            <label className="fl">
                {t("اسم القسم")}
                <input
                    className="f"
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value);
                        setError("");
                    }}
                    autoFocus
                    maxLength={100}
                    required
                />
            </label>
            <label className="fl">
                {t("الاسم بالإنجليزي (اختياري)")}
                <input
                    className="f"
                    dir="ltr"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    maxLength={100}
                />
            </label>
            <div className="fl" role="group" aria-label={t("الأيقونة")}>
                {t("الأيقونة")}
                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 8,
                        marginTop: 6,
                    }}
                >
                    {Object.keys(STORE_ICONS).map((key) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setIcon(key)}
                            aria-pressed={icon === key}
                            aria-label={key}
                            style={{
                                ...KI,
                                cursor: "pointer",
                                border: `2px solid ${icon === key ? "var(--or)" : "transparent"}`,
                            }}
                        >
                            <StoreTypeIcon name={key} />
                        </button>
                    ))}
                </div>
            </div>
        </Dialog>
    );
}

/* ---------- <dialog> بنفس classes الـ CSS (#mf .mh .mb .mfoot) ---------- */
function Dialog({
    title,
    children,
    onSubmit,
    onClose,
    okLabel,
    danger = false,
    error,
}: {
    title: string;
    children: ReactNode;
    onSubmit: () => Promise<unknown>;
    onClose: () => void;
    okLabel?: string;
    danger?: boolean;
    error?: string;
}) {
    const { t } = useAdminLang();
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (ref.current && !ref.current.open) ref.current.showModal();
    }, []);

    const [busy, setBusy] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        try {
            await onSubmit();
        } finally {
            setBusy(false);
        }
    };

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
        >
            <form id="mf" onSubmit={submit}>
                <div className="mh">
                    <h2>{title}</h2>
                    <button
                        type="button"
                        className="ib sm"
                        onClick={onClose}
                        aria-label={t("إغلاق")}
                    >
                        <Icon name="x" />
                    </button>
                </div>
                <div className="mb">
                    {children}
                    {error && (
                        <p
                            className="sm"
                            role="alert"
                            style={{ color: "var(--bad)", marginTop: 10 }}
                        >
                            {error}
                        </p>
                    )}
                </div>
                <div className="mfoot">
                    <button
                        className={`btn ${danger ? "bad" : ""}`}
                        disabled={busy}
                    >
                        {okLabel ?? t("حفظ")}
                    </button>
                    <button type="button" className="btn o" onClick={onClose}>
                        {t("إلغاء")}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
