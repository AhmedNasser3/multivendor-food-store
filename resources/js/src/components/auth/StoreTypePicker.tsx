import { useEffect, useState, type ComponentProps } from "react";
import {
    storeTypesApi,
    type ActiveStoreType,
} from "../../admin/api/storeTypes";
import { useSettings } from "../../context/SettingsContext";
import { Icon } from "../Icon";

interface Props {
    value: number | null;
    onChange: (id: number) => void;
    error?: string;
}

export default function StoreTypePicker({ value, onChange, error }: Props) {
    const { lang } = useSettings();
    const tx = (ar: string, en: string) => (lang === "ar" ? ar : en);

    const [types, setTypes] = useState<ActiveStoreType[]>([]);
    const [status, setStatus] = useState<"loading" | "ready" | "failed">(
        "loading",
    );

    useEffect(() => {
        storeTypesApi
            .active()
            .then((data) => {
                setTypes(data);
                setStatus("ready");
            })
            .catch(() => setStatus("failed"));
    }, []);

    return (
        <div style={{ marginTop: 12 }}>
            <span style={{ fontSize: 13.5 }}>
                {tx("قسم المتجر", "Store category")}
            </span>

            {status === "loading" && (
                <p className="mt">{tx("جاري التحميل...", "Loading...")}</p>
            )}
            {status === "failed" && (
                <p className="mt" role="alert">
                    {tx(
                        "تعذر تحميل الأقسام، حدّث الصفحة",
                        "Could not load categories, refresh the page",
                    )}
                </p>
            )}
            {status === "ready" && types.length === 0 && (
                <p className="mt">
                    {tx("مفيش أقسام متاحة حالياً", "No categories available")}
                </p>
            )}

            <div className="chips" style={{ flexWrap: "wrap" }}>
                {types.map((type) => (
                    <button
                        key={type.id}
                        type="button"
                        className={value === type.id ? "chip on" : "chip"}
                        aria-pressed={value === type.id}
                        onClick={() => onChange(type.id)}
                    >
                        <Icon
                            n={type.icon as ComponentProps<typeof Icon>["n"]}
                        />{" "}
                        {lang === "en" && type.name_en
                            ? type.name_en
                            : type.name}
                    </button>
                ))}
            </div>

            {error && (
                <p role="alert" style={{ fontSize: 12.5, color: "#D62A18" }}>
                    {error}
                </p>
            )}
        </div>
    );
}
