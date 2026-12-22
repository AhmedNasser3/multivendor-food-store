import { isAxiosError } from "axios";
import axios from "../../lib/axios";

export interface StoreType {
    id: number;
    name: string;
    name_en: string | null;
    icon: string;
    sort_order: number;
    is_active: boolean;
    stores_count: number;
}

export type StoreTypeInput = {
    name: string;
    name_en: string | null;
    icon: string;
};

export type ActiveStoreType = Pick<
    StoreType,
    "id" | "name" | "name_en" | "icon"
>;

const ADMIN = "/api/admin/store-types";

async function request<T>(
    method: string,
    url: string,
    data?: unknown,
): Promise<T> {
    try {
        const res = await axios.request<T>({ method, url, data });
        return res.data;
    } catch (error) {
        const message = isAxiosError(error)
            ? error.response?.data?.message
            : null;
        throw new Error(message ?? "حدث خطأ، حاول مرة أخرى");
    }
}

export const storeTypesApi = {
    active: () =>
        request<{ data: ActiveStoreType[] }>("get", "/api/store-types").then(
            (r) => r.data,
        ),
    list: () =>
        request<{ data: StoreType[] }>("get", ADMIN).then((r) => r.data),
    create: (input: StoreTypeInput) =>
        request<{ data: StoreType }>("post", ADMIN, input).then((r) => r.data),
    update: (
        id: number,
        input: Partial<StoreTypeInput & { is_active: boolean }>,
    ) =>
        request<{ data: StoreType }>("patch", `${ADMIN}/${id}`, input).then(
            (r) => r.data,
        ),
    remove: (id: number) => request<void>("delete", `${ADMIN}/${id}`),
    reorder: (ids: number[]) =>
        request<void>("put", `${ADMIN}/reorder`, { ids }),
};
