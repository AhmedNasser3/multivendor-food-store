import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, useTx } from "./api";
import OptionsSheet from "./OptionsSheet";
import { useSheet } from "./history";
import I from "./icons";
import "./shop.css";
import "./ui.css";

// طلب واحد للمفضلة لكل الأزرار
let cache: Promise<number[]> | null = null;
const savedIds = () =>
    (cache ??= api<{ id: number }[]>("wishlist")
        .then((l) => l.map((p) => p.id))
        .catch(() => []));
window.addEventListener("shop:changed", () => {
    cache = null;
});

// <ProductActions productId={product.id} />  أو  <ProductActions offerId={offer.id} />
export default function ProductActions({
    productId,
    offerId,
    initialSaved = false,
    look = "sx",
}: {
    productId?: number;
    offerId?: number;
    initialSaved?: boolean;
    look?: "sx" | "sp"; // sp = تصميم صفحة المتجر
}) {
    const { tx } = useTx();
    const go = useNavigate();
    const location = useLocation();
    const sheet = useSheet();
    const [msg, setMsg] = useState("");
    const [saved, setSaved] = useState(initialSaved);
    useEffect(() => {
        if (productId)
            savedIds().then((ids) => setSaved(ids.includes(productId)));
    }, [productId]);

    const item = { product_id: productId, offer_id: offerId };
    const open = () => {
        setMsg("");
        sheet.open();
    };

    const sp = look === "sp";

    return (
        <div
            className={sp ? "sp-buy" : "sx sx-acts"}
            style={sp ? undefined : { padding: 0, maxWidth: "none" }}
        >
            <button
                type="button"
                className={sp ? "sp-add" : "sx-btn"}
                onClick={open}
            >
                <I n="bag" size={18} />
                {sp ? tx("أضف للسلة", "Add to cart") : tx("أضف", "Add")}
            </button>
            <button
                type="button"
                className={sp ? "sp-now" : "sx-btn soft"}
                onClick={open}
            >
                <I n="bolt" size={18} />
                {tx("اشتري الآن", "Buy now")}
            </button>
            {productId && (
                <button
                    type="button"
                    className={sp ? "sp-fav" : `sx-ic ${saved ? "on" : ""}`}
                    aria-label={tx("المفضلة", "Wishlist")}
                    aria-pressed={saved}
                    onClick={() =>
                        api(`wishlist/${productId}`, "POST")
                            .then((r: any) => setSaved(r.saved))
                            .catch((e: any) => setMsg(e.message))
                    }
                >
                    <I n="heart" fill={saved} />
                </button>
            )}
            {msg && <small role="status">{msg}</small>}
            {sheet.isOpen && (
                <OptionsSheet
                    path={offerId ? `offers/${offerId}` : `products/${productId}`}
                    submitLabel={tx("أضف للسلة", "Add to cart")}
                    onClose={sheet.close}
                    onSubmit={async (c) => {
                        await api("cart", "POST", { ...item, ...c });
                        setMsg(tx("اتضاف للسلة", "Added to cart"));
                    }}
                    onBuy={(c, storeId) =>
                        go(`/checkout/${storeId}`, {
                            replace: true,
                            state: {
                                ...location.state,
                                sheet: undefined,
                                buyNow: { ...item, ...c },
                            },
                        })
                    }
                />
            )}
        </div>
    );
}
