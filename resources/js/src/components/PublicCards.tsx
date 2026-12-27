import { Link } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { Heart, Icon } from "./Icon";
import type { PublicOffer, StoreCard } from "../lib/publicTypes";

const COLORS: [string, string][] = [
    ["#9A5226", "#3D1A08"],
    ["#C2621C", "#5A2A0C"],
    ["#F26A1B", "#8E2A08"],
    ["#C92A16", "#5C0F08"],
    ["#D99200", "#6B3A05"],
    ["#B5451B", "#4A1808"],
];

/** لون ثابت لكل متجر حسب الـ slug */
export const colorOf = (key: string) =>
    COLORS[
        [...key].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length
    ];

export const gradient = (key: string) => {
    const [a, b] = colorOf(key);
    return `linear-gradient(135deg,${a},${b})`;
};

export function useMoney() {
    const { tx } = useSettings();
    return (n: number, currency: string) => {
        const symbol =
            currency === "SAR"
                ? tx({ ar: "ر.س", en: "SAR" })
                : currency === "EGP"
                  ? tx({ ar: "ج.م", en: "EGP" })
                  : currency;
        return `${Math.round(n * 100) / 100} ${symbol}`;
    };
}

export function Art({
    seed,
    src,
    icon = "utensils",
    height,
}: {
    seed: string;
    src: string | null;
    icon?: string;
    height?: number;
}) {
    return (
        <div className="art" style={{ background: gradient(seed), height }}>
            <span>
                <Icon n={icon} />
            </span>
            {src && <img src={src} alt="" loading="lazy" />}
        </div>
    );
}

export function useStatus() {
    const { tx } = useSettings();
    return (s: StoreCard) => {
        if (!s.is_accepting)
            return tx({ ar: "مش بيستقبل طلبات", en: "Not taking orders" });
        if (s.is_open === null) return null;
        return s.is_open
            ? tx({ ar: "مفتوح الآن", en: "Open now" })
            : tx({ ar: "مقفول", en: "Closed" });
    };
}

export function StoreMeta({ s }: { s: StoreCard }) {
    const { tx } = useSettings();
    const status = useStatus()(s);
    return (
        <div className="mt">
            {s.rating !== null && (
                <span className="rt">
                    <Icon n="star" /> {s.rating}
                </span>
            )}
            {s.city && (
                <span>
                    <Icon n="pin" /> {s.city}
                </span>
            )}
            <span>
                <Icon n="clock" /> {s.prep_minutes}{" "}
                {tx({ ar: "دقيقة", en: "min" })}
            </span>
            {status && <span>{status}</span>}
        </div>
    );
}

export function StoreTile({ s }: { s: StoreCard }) {
    return (
        <Link className="card" to={`/s/${s.slug}`}>
            <Art seed={s.slug} src={s.cover_url ?? s.logo_url} icon="store" />
            <div className="bd">
                <h3>{s.name}</h3>
                <StoreMeta s={s} />
            </div>
        </Link>
    );
}

export function StoreRow({
    s,
    fav,
    onFav,
}: {
    s: StoreCard;
    fav: boolean;
    onFav: () => void;
}) {
    const { t } = useSettings();
    return (
        <div className="li">
            <Link to={`/s/${s.slug}`}>
                <Art
                    seed={s.slug}
                    src={s.logo_url ?? s.cover_url}
                    icon="store"
                />
            </Link>
            <Link className="tx" to={`/s/${s.slug}`}>
                <h3>{s.name}</h3>
                <StoreMeta s={s} />
            </Link>
            <button
                className="hb"
                type="button"
                aria-label={t("favorite")}
                aria-pressed={fav}
                onClick={onFav}
            >
                <Heart on={fav} />
            </button>
        </div>
    );
}

export function OfferTile({ o }: { o: PublicOffer }) {
    const { tx } = useSettings();
    const money = useMoney();
    const image = o.image_url
        ? `linear-gradient(rgba(30,15,8,.3),rgba(30,15,8,.82)),url("${encodeURI(o.image_url)}") center/cover,`
        : "";
    return (
        <Link
            className="offer"
            to={`/s/${o.store.slug}/o/${o.id}`}
            style={{ background: image + gradient(o.store.slug) }}
        >
            <div>
                <Icon n="flame" />
            </div>
            <h3>{o.name}</h3>
            <p>
                <b>{money(o.final_price, o.currency)}</b>{" "}
                {o.original_price !== null && (
                    <s>{money(o.original_price, o.currency)}</s>
                )}
                {o.percent ? ` · -${o.percent}%` : ""}
            </p>
            <small>
                {o.store.name}
                {o.ends_at &&
                    ` · ${tx({ ar: "ينتهي", en: "Ends" })} ${o.ends_at.slice(0, 10)}`}
            </small>
        </Link>
    );
}
