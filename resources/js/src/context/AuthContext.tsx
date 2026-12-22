import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import axios from "../lib/axios";
import type { AuthUser, Portal } from "../types/auth";

interface Ctx {
    user: AuthUser | null;
    loading: boolean;
    setUser: (u: AuthUser | null) => void;
    refresh: () => Promise<AuthUser | null>;
    logout: (portal: Portal) => Promise<void>;
}

const AuthCtx = createContext<Ctx | null>(null);

export function useAuth(): Ctx {
    const context = useContext(AuthCtx);

    if (!context) {
        throw new Error("useAuth must be used inside <AuthProvider>");
    }

    return context;
}

/** بيطلع المستخدم من رد السيرفر، ولو الرد مش مستخدم حقيقي بيرجع null */
const parseUser = (data: any): AuthUser | null => {
    const raw =
        data?.user !== undefined
            ? data.user
            : data?.data !== undefined
              ? data.data
              : data;
    return raw?.id ? (raw as AuthUser) : null;
};

export function AuthProvider({
    children,
    portal,
}: {
    children: ReactNode;
    portal: Portal;
}) {
    const [user, setUserState] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    const userRef = useRef<AuthUser | null>(null);
    // بيزيد مع كل تغيير، عشان نتجاهل ردود الطلبات القديمة
    const version = useRef(0);

    const setUser = useCallback((next: AuthUser | null) => {
        version.current += 1;
        userRef.current = next;
        setUserState(next);
    }, []);

    const refresh = useCallback(async (): Promise<AuthUser | null> => {
        const requestVersion = ++version.current;

        try {
            const { data } = await axios.get("/api/me", { params: { portal } });

            // حصل login أو logout أو refresh أحدث أثناء الانتظار
            if (requestVersion !== version.current) return userRef.current;

            const next = parseUser(data);
            setUser(next);
            return next;
        } catch (error) {
            if (requestVersion !== version.current) return userRef.current;

            console.error("Auth refresh failed:", error);

            // نخرج المستخدم بس لو السيرفر قال إنه مش مسجل
            const status = axios.isAxiosError(error)
                ? error.response?.status
                : undefined;
            if (status === 401 || status === 419) setUser(null);

            return userRef.current;
        }
    }, [portal, setUser]);

    useEffect(() => {
        let alive = true;

        setLoading(true);

        refresh().finally(() => {
            if (alive) setLoading(false);
        });

        return () => {
            alive = false;
        };
    }, [refresh]);

    const logout = useCallback(
        async (requestedPortal: Portal) => {
            try {
                await axios.post(`/api/${requestedPortal}/logout`);
                setUser(null);

                try {
                    localStorage.removeItem("sfra-store");
                } catch {
                    // Ignore storage errors
                }
            } catch (error) {
                // لو الخروج فشل في السيرفر ما نبينش للمستخدم إنه خرج
                console.error("Logout failed:", error);
                throw error;
            }
        },
        [setUser],
    );

    const value = useMemo(
        () => ({ user, loading, setUser, refresh, logout }),
        [user, loading, setUser, refresh, logout],
    );

    return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
