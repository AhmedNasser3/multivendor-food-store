export type HomeData = { stores: any[]; offers: any[]; store_types: any[]; products: any[] };
export function mountSafra(root: HTMLElement): {
    setApi(api: Record<string, (...args: any[]) => unknown>): void;
    setData(data: HomeData, has: (slug: string) => boolean, money: (price: number, currency: string) => unknown): void;
    setCounts(counts: { cart?: number; wishlist?: number }): void;
    setUser(user: unknown): void;
    apply(lang: string, theme: string): void;
    destroy(): void;
};
