import {
  youtubeEmailProvider,
  youtubeProfilesProvider,
} from "@/services/discovery/youtube";
import {
  tiktokEmailProvider,
  tiktokProfilesProvider,
} from "@/services/discovery/tiktok";
import type { ProspectDiscoveryProvider } from "@/services/discovery/types";
import type { DiscoveryProviderKey } from "@/lib/discovery/actors";

const registry: Record<DiscoveryProviderKey, ProspectDiscoveryProvider> = {
  youtube_profiles: youtubeProfilesProvider,
  youtube_email: youtubeEmailProvider,
  tiktok_profiles: tiktokProfilesProvider,
  tiktok_email: tiktokEmailProvider,
};

export function getDiscoveryProvider(
  key: DiscoveryProviderKey,
): ProspectDiscoveryProvider {
  const provider = registry[key];
  if (!provider) {
    throw new Error(`Unknown discovery provider: ${key}`);
  }
  return provider;
}
