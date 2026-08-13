import { DISCOVERY_ACTORS, DEFAULT_EMAIL_DOMAINS } from "@/lib/discovery/actors";
import { extractEmails } from "@/lib/utils";
import { runActorAndGetItems } from "@/services/discovery/apify";
import type { ProspectDiscoveryProvider } from "@/services/discovery/types";
import type { DiscoveryInput, DiscoveryResult } from "@/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export const tiktokProfilesProvider: ProspectDiscoveryProvider = {
  key: "tiktok_profiles",
  async search(input: DiscoveryInput): Promise<DiscoveryResult[]> {
    const { runId, items } = await runActorAndGetItems(
      DISCOVERY_ACTORS.tiktok_profiles,
      {
        searchKeywords: [input.keyword],
        resultsPerKeyword: input.maxResults,
        maxTotalProfiles: input.maxResults,
        strictKeywordMatch: false,
        includeRecentVideos: false,
      },
    );

    return items.map((raw) => {
      const item = raw as Record<string, unknown>;
      const username =
        asString(item.username) ||
        asString(item.uniqueId) ||
        asString(item.handle);
      const displayName =
        asString(item.nickname) ||
        asString(item.displayName) ||
        username ||
        "TikTok creator";
      const bio = asString(item.bio) || asString(item.signature) || "";
      const profileUrl =
        asString(item.profileUrl) ||
        asString(item.url) ||
        (username ? `https://www.tiktok.com/@${username}` : "");
      const emails = extractEmails(bio);

      return {
        displayName,
        summary: bio.slice(0, 500) || undefined,
        locationGuess: asString(item.region) || undefined,
        contacts: [
          ...(username || profileUrl
            ? [
                {
                  type: "social" as const,
                  value: username || profileUrl,
                  platform: "tiktok",
                  url: profileUrl || undefined,
                  isPrimary: true,
                },
              ]
            : []),
          ...emails.map((email) => ({
            type: "email" as const,
            value: email,
            isPrimary: false,
          })),
        ],
        source: "tiktok_profiles",
        sourceUrl: profileUrl || undefined,
        sourceData: { ...item, apifyRunId: runId },
      };
    });
  },
};

export const tiktokEmailProvider: ProspectDiscoveryProvider = {
  key: "tiktok_email",
  async search(input: DiscoveryInput): Promise<DiscoveryResult[]> {
    const { runId, items } = await runActorAndGetItems(
      DISCOVERY_ACTORS.tiktok_email,
      {
        keyword: input.keyword,
        emailDomains: input.emailDomains ?? DEFAULT_EMAIL_DOMAINS,
        maxResults: input.maxResults,
      },
    );

    return items.map((raw) => {
      const item = raw as Record<string, unknown>;
      const email = asString(item.email);
      const title = asString(item.title) || email || "TikTok contact";
      const url = asString(item.url);
      const text = asString(item.text);

      return {
        displayName: title,
        summary: text.slice(0, 500) || undefined,
        contacts: [
          ...(email
            ? [{ type: "email" as const, value: email, isPrimary: true }]
            : []),
          ...(url
            ? [
                {
                  type: "social" as const,
                  value: url,
                  platform: "tiktok",
                  url,
                },
              ]
            : []),
        ],
        source: "tiktok_email",
        sourceUrl: url || undefined,
        sourceData: { ...item, apifyRunId: runId },
      };
    });
  },
};
