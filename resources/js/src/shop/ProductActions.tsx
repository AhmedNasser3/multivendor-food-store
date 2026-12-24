import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { api, useTx } from "./api";
import I from "./icons";
import "./shop.css";

// طلب واحد للمفضلة لكل الأزرار
let cache: Promise<number[]> | null = null;
const savedIds = () => (cache ??= api<{ id: number }[]>("wishlist").then((l) => l.map((p) => p.id)).catch(() => []));
window.addEventListener("shop:changed", () => { cache = null; });

// حطه في كارت المنتج: <ProductActions productId={product.id} />
export default function ProductActions({ productId, initialSaved = false }: { productId: number; initialSaved?: boolean }) {
    const { tx, money } = useTx();
    const go = useNavigate();
    const [info, setInfo] = useState<any>();
    const [variant, setVariant] = useState<number>();
    const [opts, setOpts] = useState<number[]>([]);
    const [qty, setQty] = useState(1);
    const [msg, setMsg] = useState("");
    const [saved, setSaved] = useState(initialSaved);
    useEffect(() => { savedIds().then((ids) => setSaved(ids.includes(productId))); }, [productId]);

    const run = (fn: () => Promise<void>) => fn().catch((e) => setMsg(e.message));
    const open = () => run(async () => {
        const d = await api(`products/${productId}`);
        setInfo(d);
        setVariant((d.variants.find((v: any) => v.is_default) ?? d.variants[0])?.id);
        setOpts([]);
        setMsg("");
    });
    const item = () => ({ product_id: productId, variant_id: variant, quantity: qty, options: opts });
    const add = () => run(async () => {
        await api("cart", "POST", item());
        setInfo(undefined);
        setMsg(tx("اتضاف للسلة", "Added to cart"));
    });
    const toggle = (g: any, id: number) => {
        const ids = g.options.map((o: any) => o.id);
        if (opts.includes(id)) return setOpts(opts.filter((x) => x !== id));
        setOpts([...(g.max_select === 1 ? opts.filter((x) => !ids.includes(x)) : opts), id]);
    };

    return (
        <div className="sx sx-acts" style={{ padding: 0, maxWidth: "none" }}>
            <button className="sx-btn" onClick={open}><I n="bag" size={18} />{tx("أضف", "Add")}</button>
            <button className="sx-btn soft" onClick={open}><I n="bolt" size={18} />{tx("اشتري الآن", "Buy now")}</button>
            <button className={`sx-ic ${saved ? "on" : ""}`} aria-label={tx("المفضلة", "Wishlist")} aria-pressed={saved}
                onClick={() => run(async () => setSaved((await api(`wishlist/${productId}`, "POST")).saved))}>
                <I n="heart" fill={saved} />
            </button>
            {msg && <small role="status">{msg}</small>}
            {info && createPortal(
                <div className="sx-over" onClick={() => setInfo(undefined)}>
                    <div className="sx-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <div className="sx-row">
                            <h3 className="grow">{info.product.name}</h3>
                            <button className="sx-ic" aria-label={tx("إغلاق", "Close")} onClick={() => setInfo(undefined)}><I n="x" /></button>
                        </div>
                        {info.variants.length > 0 && (
                            <fieldset>
                                <legend>{tx("الحجم", "Size")}</legend>
                                {info.variants.map((v: any) => (
                                    <label className="sx-opt" key={v.id}><input type="radio" checked={variant === v.id} onChange={() => setVariant(v.id)} /><span>{v.name}</span><b>{money(v.price)}</b></label>
                                ))}
                            </fieldset>
                        )}
                        {info.groups.map((g: any) => (
                            <fieldset key={g.id}>
                                <legend>{g.name}{g.is_required ? " *" : ""}</legend>
                                {g.options.map((o: any) => (
                                    <label className="sx-opt" key={o.id}><input type="checkbox" checked={opts.includes(o.id)} onChange={() => toggle(g, o.id)} /><span>{o.name}</span><b>{o.price_delta ? money(o.price_delta) : ""}</b></label>
                                ))}
                            </fieldset>
                        ))}
                        <div className="sx-row" style={{ marginTop: 16 }}>
                            <span className="grow">{tx("الكمية", "Quantity")}</span>
                            <div className="sx-qty">
                                <button aria-label={tx("نقص", "Decrease")} onClick={() => setQty(Math.max(1, qty - 1))}><I n="minus" size={16} /></button>
                                <b key={qty}>{qty}</b>
                                <button aria-label={tx("زود", "Increase")} onClick={() => setQty(Math.min(50, qty + 1))}><I n="plus" size={16} /></button>
                            </div>
                        </div>
                        {msg && <p className="sx-err">{msg}</p>}
                        <button className="sx-btn wide" onClick={add}><I n="bag" />{tx("أضف للسلة", "Add to cart")}</button>
                        <button className="sx-btn soft wide" onClick={() => go(`/checkout/${info.product.store_id}`, { state: { buyNow: item() } })}><I n="bolt" />{tx("اشتري دلوقتي", "Buy now")}</button>
                    </div>
                </div>, document.body
            )}
        </div>
    );
}
