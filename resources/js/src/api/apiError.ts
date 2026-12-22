import { isAxiosError } from "axios";

export interface ApiError {
    /** null = مفيش رد من السيرفر (شبكة) */
    status: number | null;
    message: string;
    /** أخطاء الحقول من Laravel (422)، أول رسالة لكل حقل */
    fields: Record<string, string>;
}

export function parseApiError(e: unknown): ApiError {
    if (!isAxiosError(e)) return { status: null, message: "", fields: {} };

    const data = e.response?.data as
        | { message?: string; errors?: Record<string, string[]> }
        | undefined;

    const fields: Record<string, string> = {};
    if (data?.errors) {
        for (const [k, v] of Object.entries(data.errors)) {
            if (v?.[0]) fields[k] = v[0];
        }
    }

    return {
        status: e.response?.status ?? null,
        message: data?.message ?? "",
        fields,
    };
}
