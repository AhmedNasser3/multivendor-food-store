import { useCallback, useId } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** رجوع خطوة واحدة، ولو الصفحة اتفتحت من لينك مباشر يروح للمسار البديل */
export function useBack(fallback: string) {
    const navigate = useNavigate();
    return () =>
        window.history.state?.idx > 0
            ? navigate(-1)
            : navigate(fallback, { replace: true });
}

/** نافذة محسوبة خطوة في الـ history: زرار الرجوع يقفلها هي بس */
export function useSheet() {
    const id = useId();
    const location = useLocation();
    const navigate = useNavigate();
    const isOpen = location.state?.sheet === id;
    const here = location.pathname + location.search + location.hash;
    const open = useCallback(
        () => navigate(here, { state: { ...location.state, sheet: id } }),
        [navigate, here, location.state, id],
    );
    const close = useCallback(() => navigate(-1), [navigate]);
    return { isOpen, open, close };
}

/* حفظ مكان السكرول لكل خطوة ورجوعه مع زرار الرجوع */
const positions = new Map<string, number>();
const OVER = /^\/(s\/|(store\/)?(login|register))/i;
const keyNow = () => String(window.history.state?.key ?? "start");
window.history.scrollRestoration = "manual";
window.addEventListener(
    "scroll",
    () => positions.set(keyNow(), window.scrollY),
    { passive: true },
);
const push = window.history.pushState.bind(window.history);
window.history.pushState = (data, unused, url) => {
    const before = window.location.pathname;
    push(data, unused, url);
    const after = window.location.pathname;
    // المتجر والدخول شريط فوق نفس الصفحة: مكانها ما يتحركش
    if (after !== before && !OVER.test(after)) window.scrollTo(0, 0);
    else positions.set(keyNow(), window.scrollY);
};
window.addEventListener("popstate", () => {
    const target = positions.get(keyNow()) ?? 0;
    const until = Date.now() + 2000;
    const restore = () => {
        const height = document.documentElement.scrollHeight;
        if (height - window.innerHeight >= target || Date.now() > until)
            window.scrollTo(0, target);
        else requestAnimationFrame(restore);
    };
    requestAnimationFrame(restore);
});
