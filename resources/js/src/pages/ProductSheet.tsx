import { useEffect, useState } from "react";
import { useSettings } from "../context/SettingsContext";
import axios from "../lib/axios";
import "./safra-sheet.css";

type Props = {
    product: any;
    saved: boolean;
    onSave: () => void;
    onClose: () => void;
    onCart: () => void;
    onLogin: () => void;
};

export default function ProductSheet({ product, saved, onSave, onClose, onCart, onLogin }: Props) {
    const { tx } = useSettings();
    const [info, setInfo] = useState<any>();
    const [variant, setVariant] = useState<number>();
    const [opts, setOpts] = useState<number[]>([]);
    const [qty, setQty] = useState(1);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const money = (v: number) => `${(v / 100).toFixed(2)} ${tx({ ar: "ج.م", en: "EGP" })}`;

    useEffect(() => {
        let off = false;
        setError("");
        axios
            .get(`/api/shop/products/${product.id}`)
            .then((r) => {
                if (off) return;
                const d = r.data?.data ?? r.data;
                const variants = (d.variants ?? []).filter(
                    (v: any) => v.is_available === undefined || !!v.is_available,
                );
                setInfo({ ...d, variants, groups: d.groups ?? [] });
                setVariant((variants.find((v: any) => v.is_default) ?? variants[0])?.id);
            })
            .catch(() => !off && setError(tx({ ar: "تعذر تحميل المنتج", en: "Could not load" })));
        return () => {
            off = true;
        };
    }, [product.id, attempt]);

    useEffect(() => {
        const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", key);
        return () => document.removeEventListener("keydown", key);
    }, [onClose]);

    const extra = (o: any) => Number(o.price_delta ?? o.price ?? 0);
    const chosen = info?.variants.find((v: any) => v.id === variant);
    const base = Number(
        chosen?.price ?? info?.product?.price ?? info?.product?.base_price ?? product.price ?? 0,
    );
    const total =
        (base +
            (info?.groups ?? [])
                .flatMap((g: any) => g.options)
                .filter((o: any) => opts.includes(o.id))
                .reduce((sum: number, o: any) => sum + extra(o), 0)) *
        qty;
    const need = (g: any) => Math.max(g.is_required ? 1 : 0, g.min_select ?? 0);
    const missing = info?.groups.find(
        (g: any) => g.options.filter((o: any) => opts.includes(o.id)).length < need(g),
    );

    const pick = (g: any, id: number) => {
        if (opts.includes(id)) return setOpts(opts.filter((x) => x !== id));
        const ids: number[] = g.options.map((o: any) => o.id);
        const next = g.max_select === 1 ? opts.filter((x) => !ids.includes(x)) : opts;
        if (next.filter((x) => ids.includes(x)).length < g.max_select) setOpts([...next, id]);
    };

    const add = async () => {
        setBusy(true);
        setError("");
        try {
            await axios.post("/api/shop/cart", {
                product_id: product.id,
                variant_id: variant,
                quantity: qty,
                options: opts,
            });
            window.dispatchEvent(new Event("shop:changed"));
            setDone(true);
        } catch (e: any) {
            if (e?.response?.status === 401) return onLogin();
            setError(e?.response?.data?.message ?? tx({ ar: "تعذرت الإضافة للسلة", en: "Could not add" }));
        } finally {
            setBusy(false);
        }
    };

    const choice = (id: number, on: boolean, name: string, price: string, click: () => void) => (
        <button type="button" key={id} className={`sfp-opt ${on ? "on" : ""}`} aria-pressed={on} onClick={click}>
            <span>{name}</span>
            {price && <b>{price}</b>}
        </button>
    );

    return (
        <div className="sfp-over" onClick={onClose}>
            <div className="sfp" role="dialog" aria-modal="true" aria-label={product.name} onClick={(e) => e.stopPropagation()}>
                <div
                    className="sfp-cover"
                    style={product.image_url ? { backgroundImage: `url("${encodeURI(product.image_url)}")` } : undefined}
                >
                    <button type="button" onClick={onClose} aria-label={tx({ ar: "إغلاق", en: "Close" })}>✕</button>
                    <button type="button" className={saved ? "on" : ""} onClick={onSave} aria-pressed={saved} aria-label={tx({ ar: "المفضلة", en: "Wishlist" })}>
                        {saved ? "♥" : "♡"}
                    </button>
                </div>

                <div className="sfp-body">
                    <h2>{product.name}</h2>
                    {(info?.product?.description ?? product.description) && (
                        <p>{info?.product?.description ?? product.description}</p>
                    )}
                    {!info && !error && <p role="status">{tx({ ar: "جاري التحميل…", en: "Loading…" })}</p>}

                    {info?.variants.length > 0 && (
                        <section>
                            <h3>{tx({ ar: "الحجم", en: "Size" })}</h3>
                            <div className="sfp-grid">
                                {info.variants.map((v: any) =>
                                    choice(v.id, v.id === variant, v.name, money(v.price), () => setVariant(v.id)),
                                )}
                            </div>
                        </section>
                    )}
                    {info?.groups.map((g: any) => (
                        <section key={g.id}>
                            <h3>
                                {g.name}
                                <small>{need(g) ? tx({ ar: "إجباري", en: "Required" }) : tx({ ar: "اختياري", en: "Optional" })}</small>
                            </h3>
                            <div className="sfp-grid">
                                {g.options.map((o: any) =>
                                    choice(o.id, opts.includes(o.id), o.name, extra(o) ? `+${money(extra(o))}` : "", () => pick(g, o.id)),
                                )}
                            </div>
                        </section>
                    ))}
                    {error && <p role="alert" className="sfp-error">{error}</p>}
                </div>

                <div className="sfp-dock">
                    {done ? (
                        <>
                            <button type="button" className="sfp-ghost" onClick={onClose}>{tx({ ar: "كمّل تسوق", en: "Keep shopping" })}</button>
                            <button type="button" className="sfp-main" onClick={onCart}>{tx({ ar: "اتضاف ✓ عرض السلة", en: "Added ✓ View cart" })}</button>
                        </>
                    ) : !info && error ? (
                        <button type="button" className="sfp-main" onClick={() => setAttempt(attempt + 1)}>{tx({ ar: "حاول تاني", en: "Retry" })}</button>
                    ) : (
                        <>
                            <div className="sfp-qty">
                                <button type="button" aria-label={tx({ ar: "نقص", en: "Decrease" })} onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                                <b>{qty}</b>
                                <button type="button" aria-label={tx({ ar: "زود", en: "Increase" })} onClick={() => setQty(Math.min(50, qty + 1))}>+</button>
                            </div>
                            <button type="button" className="sfp-main" disabled={!info || busy || !!missing} onClick={add}>
                                {missing
                                    ? `${tx({ ar: "اختار", en: "Choose" })}: ${missing.name}`
                                    : `${tx({ ar: "أضف للسلة", en: "Add to cart" })}${info ? ` · ${money(total)}` : ""}`}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
