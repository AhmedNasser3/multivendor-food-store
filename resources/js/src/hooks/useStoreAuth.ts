import { useCallback } from "react";
import axios, { ensureCsrf } from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { useAuthRequest } from "./useAuthRequest";
import type { AuthUser, StoreRegisterPayload } from "../types/auth";

export function useStoreAuth() {
    const { setUser } = useAuth();
    const { loading, error, fieldErrors, run, reset } = useAuthRequest();

    const login = useCallback(
        (login: string, password: string, remember = false) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/store/login", {
                    login,
                    password,
                    remember,
                });
                setUser(data);
                return data;
            }),
        [run, setUser],
    );

    const register = useCallback(
        (form: StoreRegisterPayload) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/store/register", {
                    owner_name: form.owner_name,
                    phone: form.phone,
                    email: form.email,
                    password: form.password,
                    password_confirmation: form.confirm,
                    store_name: form.store_name,
                    store_type_id: form.store_type_id,
                    store_phone: form.store_phone || null,
                    city: form.city,
                    area: form.area || null,
                    address_line: form.address_line || null,
                    supports_delivery: form.supports_delivery,
                    terms: form.terms,
                });
                setUser(data);
                return data;
            }),
        [run, setUser],
    );

    return { login, register, loading, error, fieldErrors, reset };
}
