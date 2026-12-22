/**
 * كل روابط الموقع في مكان واحد.
 * الصفحات الجاية (العروض، المنتج، السلة...) هتتضاف هنا وفي App.tsx.
 * مثال لصفحة مطعم بعدين: place: (id: string) => `/place/${id}`
 */
export const ROUTES = {
    home: "/",
    offers: "/offers",
    games: "/games",
    orders: "/orders",
    me: "/me",
    cart: "/cart",
    login: "/login",
    register: "/register",
    forgot: "/forgot-password",
    terms: "/terms",
} as const;
