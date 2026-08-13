export const DISCOVERY_ACTORS = {
  youtube_profiles:
    process.env.DISCOVERY_ACTOR_YOUTUBE_PROFILES ??
    "maximedupre/youtube-channel-search-scraper",
  youtube_email:
    process.env.DISCOVERY_ACTOR_YOUTUBE_EMAIL ?? "easyapi/youtube-email-scraper",
  tiktok_profiles:
    process.env.DISCOVERY_ACTOR_TIKTOK_PROFILES ??
    "coregent/tiktok-profile-scraper",
  tiktok_email:
    process.env.DISCOVERY_ACTOR_TIKTOK_EMAIL ?? "easyapi/tiktok-email-scraper",
} as const;

export type DiscoveryProviderKey = keyof typeof DISCOVERY_ACTORS;

export const DEFAULT_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
  "yahoo.co.uk",
  "googlemail.com",
];

export function sourcesToProviders(
  sources: string[],
): DiscoveryProviderKey[] {
  const keys: DiscoveryProviderKey[] = [];
  if (sources.includes("youtube")) {
    keys.push("youtube_profiles", "youtube_email");
  }
  if (sources.includes("tiktok")) {
    keys.push("tiktok_profiles", "tiktok_email");
  }
  return keys;
}
