import { useCallback, useEffect, useState } from "react";
import axios, { ensureCsrf } from "../lib/axios";
import { parseApiError } from "../lib/apiError";

const TEXT = ["phone", "phone2", "whatsapp", "email", "description", "city", "area", "address_line"] as const;
export type Field = (typeof TEXT)[number];

export type StoreProfile = Record<Field, string> & {
    id: number;
    name: string;
    status: string;
    logo_url: string | null;
    cover_url: string | null;
    gallery: { id: number; url: string }[];
};

export function useStoreProfile() {
    const [profile, setProfile] = useState<StoreProfile | null>(null);
    const [form, setForm] = useState<Partial<Record<Field, string>>>({});
    const [logo, setLogo] = useState<File | null>(null);
    const [cover, setCover] = useState<File | null>(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [gallery, setGallery] = useState<File[]>([]);
    const [removed, setRemoved] = useState<number[]>([]);
    const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [message, setMessage] = useState("");

    const apply = useCallback((p: StoreProfile) => {
        setProfile(p);
        setForm(Object.fromEntries(TEXT.map((k) => [k, p[k] ?? ""])));
        setLogo(null);
        setCover(null);
        setRemoveCover(false);
        setGallery([]);
        setRemoved([]);
    }, []);

    const reload = useCallback(async () => {
        setStatus("loading");
        try {
            const { data } = await axios.get("/api/store/my/profile");
            apply(data.data);
            setStatus("ready");
        } catch {
            setStatus("error");
        }
    }, [apply]);

    useEffect(() => {
        reload();
    }, [reload]);

    const setField = (key: Field, value: string) => setForm((f) => ({ ...f, [key]: value }));

    const save = async () => {
        setErrors({});
        setMessage("");

        if (!logo && !profile?.logo_url) {
            setErrors({ logo: "لوجو المطعم إلزامي" });
            return;
        }

        const body = new FormData();
        TEXT.forEach((k) => body.append(k, form[k] ?? ""));
        if (logo) body.append("logo", logo);
        if (cover) body.append("cover", cover);
        if (removeCover) body.append("remove_cover", "1");
        gallery.forEach((file) => body.append("gallery[]", file));
        removed.forEach((id) => body.append("remove_images[]", String(id)));

        setSaving(true);
        try {
            await ensureCsrf();
            const { data } = await axios.post("/api/store/my/profile", body);
            apply(data.data);
            setMessage("تم حفظ البيانات");
            window.setTimeout(() => setMessage(""), 3000);
        } catch (e) {
            const p = parseApiError(e);
            setErrors(p.fields);
            setMessage(p.status === 422 ? "راجع الحقول المعلّمة" : "تعذر الحفظ، حاول تاني");
        } finally {
            setSaving(false);
        }
    };

    return {
        profile, form, setField, logo, setLogo, cover, setCover, removeCover, setRemoveCover,
        gallery, setGallery, removed, setRemoved, status, saving, errors, message, save, reload,
    };
}
