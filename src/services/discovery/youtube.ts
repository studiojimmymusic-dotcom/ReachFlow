import { DISCOVERY_ACTORS, DEFAULT_EMAIL_DOMAINS } from "@/lib/discovery/actors";
import { extractEmails } from "@/lib/utils";
import { runActorAndGetItems } from "@/services/discovery/apify";
import type { ProspectDiscoveryProvider } from "@/services/discovery/types";
import type { DiscoveryInput, DiscoveryResult } from "@/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export const youtubeProfilesProvider: ProspectDiscoveryProvider = {
  key: "youtube_profiles",
  async search(input: DiscoveryInput): Promise<DiscoveryResult[]> {
    const { runId, items } = await runActorAndGetItems(
      DISCOVERY_ACTORS.youtube_profiles,
      {
        searchTerms: [input.keyword],
        maxChannelsPerSearchTerm: input.maxResults,
        maxTotalResults: input.maxResults,
        countryHint: input.countryHint ?? "NG",
        languageHint: "en",
        discoveryMode: "channel",
      },
    );

    return items.map((raw) => {
      const item = raw as Record<string, unknown>;
      const title =
        asString(item.title) ||
        asString(item.channelName) ||
        asString(item.name) ||
        "Unknown channel";
      const url =
        asString(item.channelUrl) ||
        asString(item.url) ||
        asString(item.customUrl);
      const description =
        asString(item.description) || asString(item.about) || "";
      const emails = extractEmails(description);
      const handle = asString(item.handle) || asString(item.username);

      return {
        displayName: title,
        summary: description.slice(0, 500) || undefined,
        locationGuess:
          asString(item.country) || asString(item.location) || undefined,
        contacts: [
          ...(url
            ? [
                {
                  type: "social" as const,
                  value: handle || url,
                  platform: "youtube",
                  url,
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
        source: "youtube_profiles",
        sourceUrl: url || undefined,
        sourceData: { ...item, apifyRunId: runId },
      };
    });
  },
};

export const youtubeEmailProvider: ProspectDiscoveryProvider = {
  key: "youtube_email",
  async search(input: DiscoveryInput): Promise<DiscoveryResult[]> {
    const { runId, items } = await runActorAndGetItems(
      DISCOVERY_ACTORS.youtube_email,
      {
        keyword: input.keyword,
        emailDomains: input.emailDomains ?? DEFAULT_EMAIL_DOMAINS,
        maxResults: input.maxResults,
      },
    );

    return items.map((raw) => {
      const item = raw as Record<string, unknown>;
      const email = asString(item.email);
      const title = asString(item.title) || email || "YouTube contact";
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
                  platform: "youtube",
                  url,
                },
              ]
            : []),
        ],
        source: "youtube_email",
        sourceUrl: url || undefined,
        sourceData: { ...item, apifyRunId: runId },
      };
    });
  },
};
