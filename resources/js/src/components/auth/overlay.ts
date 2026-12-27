import { createContext } from "react";
import type { AuthUser, Portal } from "../../types/auth";

export const OverlayContext = createContext<{
    /** الصفحة اللي ورا الفورم */
    back: string;
    /** المستخدم المسجّل في بوابة الصفحة دي، لو مختلفة عن بوابة الفورم */
    outer: { user: AuthUser | null; logout: (p: Portal) => unknown; portal: Portal } | null;
} | null>(null);
