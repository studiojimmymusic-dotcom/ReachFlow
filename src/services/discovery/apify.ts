import { ApifyClient } from "apify-client";
import { getServerEnv } from "@/lib/env";

let client: ApifyClient | null = null;

export function getApifyClient() {
  if (!client) {
    const env = getServerEnv();
    client = new ApifyClient({ token: env.APIFY_API_TOKEN });
  }
  return client;
}

export async function runActorAndGetItems<T = Record<string, unknown>>(
  actorId: string,
  input: Record<string, unknown>,
): Promise<{ runId: string; items: T[] }> {
  const apify = getApifyClient();
  const run = await apify.actor(actorId).call(input, {
    waitSecs: 300,
  });
  const { items } = await apify.dataset(run.defaultDatasetId).listItems();
  return { runId: run.id, items: items as T[] };
}
