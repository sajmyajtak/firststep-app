export const APP_NAME = "FirstStep";

export const CATEGORIES = [
  { id: "art", label: "Umění a ilustrace", emoji: "🎨" },
  { id: "music", label: "Hudba", emoji: "🎧" },
  { id: "podcast", label: "Podcasty", emoji: "🎙️" },
  { id: "video", label: "Video a film", emoji: "🎬" },
  { id: "writing", label: "Psaní a literatura", emoji: "✍️" },
  { id: "games", label: "Hry", emoji: "🎮" },
  { id: "education", label: "Vzdělávání", emoji: "📚" },
  { id: "food", label: "Jídlo a vaření", emoji: "🍳" },
  { id: "photo", label: "Fotografie", emoji: "📷" },
  { id: "fitness", label: "Zdraví a fitness", emoji: "💪" },
  { id: "tech", label: "Technologie", emoji: "💻" },
  { id: "other", label: "Ostatní", emoji: "✨" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryLabel(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Ostatní";
}

export const ACCENT_COLORS = [
  "#7c5cff",
  "#ff5c8a",
  "#ff7a45",
  "#f5b700",
  "#22c55e",
  "#14b8a6",
  "#0ea5e9",
  "#6366f1",
  "#e11d48",
  "#111827",
];

/** Slugs that cannot be used for creator pages because they collide with routes. */
export const RESERVED_SLUGS = new Set([
  "api",
  "login",
  "signup",
  "logout",
  "explore",
  "feed",
  "studio",
  "settings",
  "memberships",
  "notifications",
  "messages",
  "checkout",
  "posts",
  "admin",
  "help",
  "about",
  "terms",
  "privacy",
  "pricing",
  "_next",
  "static",
  "seed",
  "favicon.ico",
]);
