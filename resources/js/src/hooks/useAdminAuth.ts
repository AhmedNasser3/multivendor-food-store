import { useCallback } from "react";
import axios, { ensureCsrf } from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { useAuthRequest } from "./useAuthRequest";
import type { AdminRegisterPayload, AuthUser } from "../types/auth";

export function useAdminAuth() {
    const { setUser } = useAuth();
    const { loading, error, fieldErrors, run, reset } = useAuthRequest();

    const login = useCallback(
        (login: string, password: string, remember = false) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/admin/login", {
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
        (form: AdminRegisterPayload) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/admin/register", {
                    name: form.name,
                    email: form.email,
                    phone: form.phone || null,
                    password: form.password,
                    password_confirmation: form.confirm,
                    registration_key: form.registration_key,
                });
                setUser(data);
                return data;
            }),
        [run, setUser],
    );

    return { login, register, loading, error, fieldErrors, reset };
}
