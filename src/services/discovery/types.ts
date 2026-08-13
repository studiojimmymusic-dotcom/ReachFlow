import type {
  DiscoveryInput,
  DiscoveryResult,
} from "@/types";

export interface ProspectDiscoveryProvider {
  readonly key: string;
  search(input: DiscoveryInput): Promise<DiscoveryResult[]>;
}
