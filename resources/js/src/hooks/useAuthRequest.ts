import { useCallback, useState } from "react";
import { parseApiError } from "../lib/apiError";
import { useAuthText } from "../i18n/authText";

/**
 * Hook أساسي بتبنى عليه كل هوكات الدخول والتسجيل:
 * بيدير loading + رسالة الخطأ العامة + أخطاء الحقول (422).
 */
export function useAuthRequest() {
    const a = useAuthText();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const reset = useCallback(() => {
        setError("");
        setFieldErrors({});
    }, []);

    const run = useCallback(
        async <T,>(fn: () => Promise<T>): Promise<T | null> => {
            reset();
            setLoading(true);
            try {
                return await fn();
            } catch (e) {
                const p = parseApiError(e);
                setFieldErrors(p.fields);
                if (p.status === 422) {
                    // أخطاء الحقول بتتعرض تحت كل حقل
                    setError("");
                } else if (p.status === null) {
                    setError(a("errNetwork"));
                } else if (p.status === 429) {
                    setError(a("errThrottle"));
                } else {
                    setError(p.message || a("errGeneric"));
                }
                return null;
            } finally {
                setLoading(false);
            }
        },
        [a, reset],
    );

    return { loading, error, fieldErrors, run, reset };
}
