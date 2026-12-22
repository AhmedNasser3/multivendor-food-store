import { useCallback, useEffect, useState } from "react";
import axios, { ensureCsrf } from "../lib/axios";
import { parseApiError } from "../lib/apiError";

export type Day = { off: boolean; all: boolean; periods: { from: string; to: string }[] };
export type Table = { id?: number; label: string; seats: number; area: string | null; is_active: boolean };
type Num = number | string | null;
export type Operations = {
    open: boolean;
    hours: Day[];
    exceptions: (Day & { date: string; note: string | null })[];
    services: {
        pickup: { on: boolean; eta: Num };
        dine: { on: boolean };
        delivery: { on: boolean; fee: Num; min: Num; free: Num; eta: Num };
    };
    tables: Table[];
    is_open_now: boolean;
};

const URL = "/api/store/my/operations";

export function useStoreOperations() {
    const [ops, setOps] = useState<Operations | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [message, setMessage] = useState("");

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const { data } = await axios.get(URL);
            setOps(data.data);
        } catch {
            setFailed(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const update = (patch: Partial<Operations>) => {
        setMessage("");
        setOps((o) => o && { ...o, ...patch });
    };

    const save = async () => {
        if (!ops) return;
        setSaving(true);
        setErrors([]);
        setMessage("");
        try {
            await ensureCsrf();
            const { data } = await axios.put(URL, ops);
            setOps(data.data);
            setMessage("تم حفظ المواعيد وطرق الطلب");
        } catch (e) {
            const p = parseApiError(e);
            setErrors([...new Set(Object.values(p.fields as Record<string, string>))]);
            setMessage(p.status === 422 ? "راجع البيانات" : "تعذر الحفظ، حاول تاني");
        } finally {
            setSaving(false);
        }
    };

    return { ops, update, failed, load, save, saving, errors, message };
}
