// Small line icons of the public site, drawn in the current text colour. Decorative: a text label always stands next to them.
const PATHS = {
  kiyim: "M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z",
  poyabzal: "M3 7v10h18v-2c0-2-2-3-4-3-3-1-5-3-6-6l-2 2H6L3 7Zm0 7h18M12 9l2-1M14 11l2-1",
  kosmetika: "M9 11V6l5-3v8M8 11h7v3H8zM7 14h9v7H7z",
  elektronika: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm3 17h2",
  kafe: "M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h1a3 3 0 0 1 0 6h-1M8 3v3M12 3v3",
  bag: "M5 8h14l1 13H4L5 8Zm4 3V7a3 3 0 0 1 6 0v4",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  pin: "M12 21c4-5 7-8 7-12a7 7 0 0 0-14 0c0 4 3 7 7 12Zm0-9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  cube: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7M12 12v10",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2",
  phone: "M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z",
  play: "M7 4v16l13-8L7 4Z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  reset: "M4 4v5h5M4.500 9A8 8 0 1 1 4 13",
  expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  close: "M6 6l12 12M18 6 6 18",
  send: "M21 4 3 11l5 2 2 6 3-4 5 4 3-15ZM8 13l9-6-7 8",
} as const;

export type IconName = keyof typeof PATHS;

/** The icon of a category; one the admin adds later gets the shopping bag. */
export function categoryIcon(slug: string): IconName {
  return ["kiyim", "poyabzal", "kosmetika", "elektronika", "kafe"].includes(slug) ? (slug as IconName) : "bag";
}

export default function Icon({ name, size = 28 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
