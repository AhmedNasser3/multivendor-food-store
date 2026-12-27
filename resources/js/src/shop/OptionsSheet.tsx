import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, Heart, Minus, Plus } from "lucide-react";
import { api, useTx } from "./api";
import Drawer from "./Drawer";

export type Choice = {
    variant_id?: number;
    options: number[];
    quantity: number;
};

/** شريط المنتج: الأحجام والإضافات، نفسه في المتجر والرئيسية والمفضلة والسلة */
export default function OptionsSheet({
    path,
    initial,
    image,
    description,
    price,
    stats,
    children,
    submitLabel,
    onSubmit,
    onBuy,
    onClose,
}: {
    path: string; // products/5 أو offers/3
    initial?: Choice;
    image?: string | null;
    description?: string | null;
    price?: number; // سعر العرض أو المنتج من غير أحجام
    stats?: ReactNode[];
    children?: ReactNode;
    submitLabel: string;
    onSubmit: (choice: Choice) => Promise<unknown>;
    onBuy?: (choice: Choice, storeId: number) => void;
    onClose: () => void;
}) {
    const { tx, money } = useTx();
    const [info, setInfo] = useState<any>();
    const [variant, setVariant] = useState<number>();
    const [opts, setOpts] = useState<number[]>(initial?.options ?? []);
    const [qty, setQty] = useState(initial?.quantity ?? 1);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const [saved, setSaved] = useState(false);
    const productId = path.startsWith("products/")
        ? Number(path.split("/")[1])
        : null;

    useEffect(() => {
        api(path)
            .then((d: any) => {
                setInfo(d);
                setVariant(
                    initial?.variant_id ??
                        (d.variants.find((v: any) => v.is_default) ??
                            d.variants[0])?.id,
                );
            })
            .catch((e: any) => setMsg(e.message));
        if (productId)
            api<{ id: number }[]>("wishlist")
                .then((l) => setSaved(l.some((p) => p.id === productId)))
                .catch(() => {});
    }, [path]);

    const limit = (g: any) => Number(g.max_select) || g.options.length;
    const need = (g: any) =>
        Math.max(Number(g.min_select) || 0, g.is_required ? 1 : 0);
    const picked = (g: any) =>
        g.options.filter((o: any) => opts.includes(o.id)).length;
    const toggle = (g: any, id: number) => {
        setMsg("");
        if (opts.includes(id)) return setOpts(opts.filter((x) => x !== id));
        const ids: number[] = g.options.map((o: any) => o.id);
        if (limit(g) === 1)
            return setOpts([...opts.filter((x) => !ids.includes(x)), id]);
        if (picked(g) < limit(g)) setOpts([...opts, id]);
    };

    const choice = (): Choice | null => {
        const missing = info.groups.find((g: any) => picked(g) < need(g));
        if (missing) {
            setMsg(`${tx("اختار", "Choose")}: ${missing.name}`);
            return null;
        }
        return { variant_id: variant, options: opts, quantity: qty };
    };
    const submit = async () => {
        const c = choice();
        if (!c) return;
        setBusy(true);
        try {
            await onSubmit(c);
            onClose();
        } catch (e: any) {
            setMsg(e?.response?.data?.message ?? e.message);
            setBusy(false);
        }
    };

    const base =
        info?.variants.find((v: any) => v.id === variant)?.price ??
        price ??
        info?.product.price ??
        info?.product.base_price;
    const extras =
        info?.groups
            .flatMap((g: any) => g.options)
            .filter((o: any) => opts.includes(o.id))
            .reduce((n: number, o: any) => n + Number(o.price_delta || 0), 0) ??
        0;
    const picture = image ?? info?.product.image_url;
    const text = description ?? info?.product.description;
    const pill = (
        key: number,
        on: boolean,
        name: string,
        extra: string,
        click: () => void,
    ) => (
        <button
            type="button"
            key={key}
            className={`opt ${on ? "on" : ""}`}
            aria-pressed={on}
            onClick={click}
        >
            {name}
            {extra && <small> {extra}</small>}
        </button>
    );

    return (
        <Drawer label={info?.product.name ?? ""} onClose={onClose}>
            <div
                className="cover big-c"
                style={
                    picture
                        ? { backgroundImage: `url("${encodeURI(picture)}")` }
                        : undefined
                }
            >
                <button
                    type="button"
                    className="ib"
                    aria-label={tx("رجوع", "Back")}
                    onClick={onClose}
                >
                    <ChevronRight />
                </button>
                {productId && (
                    <button
                        type="button"
                        className={`fav ${saved ? "on" : ""}`}
                        aria-label={tx("المفضلة", "Wishlist")}
                        aria-pressed={saved}
                        onClick={() =>
                            api(`wishlist/${productId}`, "POST")
                                .then((r: any) => setSaved(r.saved))
                                .catch((e: any) => setMsg(e.message))
                        }
                    >
                        <Heart />
                    </button>
                )}
            </div>
            <div className="pad">
                {!info &&
                    !msg &&
                    [30, 20, 48, 48, 48].map((h, n) => (
                        <div
                            key={n}
                            className="art sk ui-gap"
                            style={{ height: h }}
                        />
                    ))}
                {info && (
                    <>
                        <h2>{info.product.name}</h2>
                        {base != null && (
                            <p className="price">
                                <b>{money(base)}</b>
                            </p>
                        )}
                        {!!stats?.length && (
                            <div className="stats">{stats}</div>
                        )}
                        {text && <p>{text}</p>}
                        {children}
                        {info.variants.length > 0 && (
                            <>
                                <h3>{tx("الحجم", "Size")}</h3>
                                {info.variants.map((v: any) =>
                                    pill(
                                        v.id,
                                        variant === v.id,
                                        v.name,
                                        money(v.price),
                                        () => setVariant(v.id),
                                    ),
                                )}
                            </>
                        )}
                        {info.groups.map((g: any) => (
                            <div key={g.id}>
                                <h3>
                                    {g.name}{" "}
                                    <small className="ui-mute">
                                        {need(g) > 0
                                            ? tx("إجباري", "Required")
                                            : tx("اختياري", "Optional")}
                                        {limit(g) > 1 &&
                                            ` (${tx("لحد", "up to")} ${limit(g)})`}
                                    </small>
                                </h3>
                                {g.options.map((o: any) =>
                                    pill(
                                        o.id,
                                        opts.includes(o.id),
                                        o.name,
                                        o.price_delta
                                            ? `+${money(o.price_delta)}`
                                            : "",
                                        () => toggle(g, o.id),
                                    ),
                                )}
                            </div>
                        ))}
                    </>
                )}
                {msg && (
                    <p className="ln ui-error" role="alert">
                        {msg}
                    </p>
                )}
                {info && (
                    <div className="dock">
                        <div className="qty">
                            <button
                                type="button"
                                aria-label={tx("نقص", "Decrease")}
                                onClick={() => setQty(Math.max(1, qty - 1))}
                            >
                                <Minus />
                            </button>
                            <b>{qty}</b>
                            <button
                                type="button"
                                aria-label={tx("زود", "Increase")}
                                onClick={() => setQty(Math.min(50, qty + 1))}
                            >
                                <Plus />
                            </button>
                        </div>
                        <button
                            type="button"
                            className="btn"
                            disabled={busy}
                            onClick={submit}
                        >
                            {submitLabel}
                            {base != null &&
                                ` · ${money((Number(base) + extras) * qty)}`}
                        </button>
                    </div>
                )}
                {info && onBuy && (
                    <button
                        type="button"
                        className="ui-buy"
                        onClick={() => {
                            const c = choice();
                            if (c) onBuy(c, info.product.store_id);
                        }}
                    >
                        {tx("اشتري دلوقتي", "Buy now")}
                    </button>
                )}
            </div>
        </Drawer>
    );
}
