import { useCallback } from "react";
import axios, { ensureCsrf } from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { useAuthRequest } from "./useAuthRequest";
import type { AuthUser, CustomerRegisterPayload } from "../types/auth";

export function useCustomerAuth() {
    const { setUser } = useAuth();
    const { loading, error, fieldErrors, run, reset } = useAuthRequest();

    const login = useCallback(
        (phone: string, password: string, remember = false) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/customer/login", {
                    login: phone,
                    password,
                    remember,
                });
                setUser(data);
                return data;
            }),
        [run, setUser],
    );

    const register = useCallback(
        (form: CustomerRegisterPayload) =>
            run(async () => {
                await ensureCsrf();
                const { data } = await axios.post<AuthUser>("/api/customer/register", {
                    name: form.name,
                    phone: form.phone,
                    email: form.email || null,
                    password: form.password,
                    password_confirmation: form.confirm,
                    terms: form.terms,
                });
                setUser(data);
                return data;
            }),
        [run, setUser],
    );

    return { login, register, loading, error, fieldErrors, reset };
}
