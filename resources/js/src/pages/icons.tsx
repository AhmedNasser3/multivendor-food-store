const P = {
    bag: "M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2",
    bolt: "M13 3 5 13h6l-1 8 8-10h-6l1-8Z",
    heart: "M12 20s-8-4.800-8-11a4.300 4.300 0 0 1 8-2.500A4.300 4.300 0 0 1 20 9c0 6.200-8 11-8 11Z",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    trash: "M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13",
    x: "M6 6l12 12M18 6 6 18",
    check: "m5 12 5 5 9-10",
    arrow: "M19 12H5m6-6-6 6 6 6",
    bike: "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 16l4-7h5l3 7M9 6h3",
    store: "M4 10v10h16V10M3 10l2-6h14l2 6H3Zm7 10v-5h4v5",
    table: "M3 9h18M6 9l-2 11m14-11 2 11M5 5h14l2 4H3l2-4Z",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2",
    flame: "M12 21c4 0 6-3 6-6 0-5-6-12-6-12s1 4-2 7c-1-1-1-2-1-2s-3 3-3 7 2 6 6 6Z",
    phone: "M5 3h4l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2Z",
    whatsapp: "M3 21l1.700-4.800A9 9 0 1 1 8 19.500L3 21Zm6-12.500c-.500 3.500 3.500 7.500 7 6.500l.500-1.800-2.500-1-1 1.200c-1.500-.700-2.500-1.700-3.200-3.200l1.200-1-1-2.500-1 1.800Z",
    share: "M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5",
    star: "m12 3 2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.900L12 3Z",
    pin: "M12 21s7-6.200 7-12a7 7 0 1 0-14 0c0 5.800 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
    refresh: "M20 11a8 8 0 1 0-2 6m2 3v-4h-4",
};
export type IconName = keyof typeof P;
export default function I({ n, size = 20, fill }: { n: IconName; size?: number; fill?: boolean }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor"
            strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={P[n]} />
        </svg>
    );
}
