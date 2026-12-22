const API = import.meta.env.VITE_API_URL ?? "/api";

/** يفترض Sanctum بالكوكيز. لو storeTypes.ts عندك بيبعت Bearer token، ضيفه هنا في headers. */
export async function adminApi<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
    const xsrf = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];
    const res = await fetch(`${API}/admin/${path}`, {
        method,
        credentials: "include",
        headers: {
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(xsrf ? { "X-XSRF-TOKEN": decodeURIComponent(xsrf) } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        const e = await res.json().catch(() => null);
        throw new Error(e?.message || "حدث خطأ، حاول مرة أخرى");
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
}

export interface Meta { current_page: number; last_page: number; total: number }
export interface Paged<T> { data: T[]; meta: Meta; counts?: Record<string, number> }

export interface AdminUser {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    is_active: boolean;
    platform_role_id: number | null;
    platform_role: string | null;
    stores: { store_id: number; store: string; role_id: number; role: string; is_primary_owner: boolean }[];
}
