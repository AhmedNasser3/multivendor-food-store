export const STORE_ICONS: Record<string, string> = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  utensils: 'M3 2v7c0 1.1.9 2 2 2h4V2M6 2v20M21 15V2a5 5 0 0 0-5 5v6h5zm0 0v7',
  coffee: 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1a3 3 0 0 1 0 6h-1M8 2v3M12 2v3',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-2 1-5 1-8z',
  bowl: 'M3 11h18a9 9 0 0 1-18 0zM8 21h8M9 4v3M13 3v4',
  burger: 'M4 10a8 6 0 0 1 16 0zM3 14h18M5 17h14v1a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z',
  cake: 'M4 21V12h16v9zM4 16c3 2 5-2 8 0s5 2 8 0M12 8v4M12 3v2',
  cart: 'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  wrench: 'M15 6a4 4 0 0 0-5 5l-7 7 3 3 7-7a4 4 0 0 0 5-5l-3 3-3-3z',
  car: 'M3 17v-5l2-6h14l2 6v5zM3 12h18M7 17v3M17 17v3',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-6 0-4-7 0 0 4-7 6 0 0 0',
};

export default function StoreTypeIcon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={STORE_ICONS[name] ?? STORE_ICONS.grid} />
    </svg>
  );
}
