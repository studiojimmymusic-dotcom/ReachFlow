export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "DISCOVERING",
  "READY_FOR_REVIEW",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ARCHIVED",
] as const;

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const MESSAGE_STATUSES = [
  "GENERATING",
  "GENERATED",
  "PENDING_REVIEW",
  "EDITED",
  "APPROVED",
  "REJECTED",
  "QUEUED",
  "SENDING",
  "SENT",
  "FAILED",
  "BOUNCED",
] as const;

export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const DISCOVERY_SOURCES = ["youtube", "tiktok"] as const;
export type DiscoverySource = (typeof DISCOVERY_SOURCES)[number];

export const MESSAGE_CHANNELS = [
  "email",
  "whatsapp",
  "instagram",
  "x",
  "facebook",
  "telegram",
] as const;

export type MessageChannel = (typeof MESSAGE_CHANNELS)[number];

export type ContactType = "email" | "phone" | "social" | "website";

export interface ScoreBreakdown {
  relevance: number;
  location: number;
  contacts: number;
  sourceQuality: number;
  confidence: number;
}

export interface PersonalizationFact {
  fact: string;
  sourceField?: string;
}

export interface DiscoveryInput {
  keyword: string;
  location?: string;
  maxResults: number;
  emailDomains?: string[];
  countryHint?: string;
}

export interface DiscoveryContact {
  type: ContactType;
  value: string;
  platform?: string;
  url?: string;
  isPrimary?: boolean;
}

export interface DiscoveryResult {
  displayName: string;
  summary?: string;
  locationGuess?: string;
  contacts: DiscoveryContact[];
  source: string;
  sourceUrl?: string;
  sourceData: Record<string, unknown>;
}

export interface QualificationResult {
  isRelevant: boolean;
  confidence: number;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  category: string;
  location: string | null;
  genre: string[];
  personalizationFacts: PersonalizationFact[];
  summary: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  personalizationFacts: PersonalizationFact[];
}

export interface MessageValidationResult {
  ok: boolean;
  accuracy: boolean;
  personalization: boolean;
  tone: boolean;
  length: boolean;
  spamminess: boolean;
  cta: boolean;
  safety: boolean;
  issues: string[];
}

export interface SendMessageInput {
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
  idempotencyKey: string;
  tags?: Record<string, string>;
  headers?: Record<string, string>;
}

export interface SendMessageResult {
  providerMessageId: string;
  raw?: unknown;
}
