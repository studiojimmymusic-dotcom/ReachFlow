import {
  normalizeEmail,
  normalizePhone,
  normalizeUrl,
} from "@/lib/utils";
import type { DiscoveryContact, DiscoveryResult } from "@/types";

export function normalizeDiscoveryResult(
  result: DiscoveryResult,
): DiscoveryResult {
  return {
    ...result,
    displayName: result.displayName.trim() || "Unknown",
    summary: result.summary?.trim() || undefined,
    locationGuess: result.locationGuess?.trim() || undefined,
    sourceUrl: result.sourceUrl ? normalizeUrl(result.sourceUrl) : undefined,
    contacts: result.contacts
      .map(normalizeContact)
      .filter((c): c is DiscoveryContact => Boolean(c)),
  };
}

function normalizeContact(contact: DiscoveryContact): DiscoveryContact | null {
  const value = contact.value.trim();
  if (!value) return null;

  if (contact.type === "email") {
    const normalized = normalizeEmail(value);
    if (!normalized.includes("@")) return null;
    return { ...contact, value: normalized };
  }
  if (contact.type === "phone") {
    const normalized = normalizePhone(value);
    if (normalized.length < 7) return null;
    return { ...contact, value: normalized };
  }
  if (contact.type === "social" || contact.type === "website") {
    const url = contact.url ? normalizeUrl(contact.url) : normalizeUrl(value);
    return {
      ...contact,
      value: value.replace(/^@/, ""),
      url: url || contact.url,
    };
  }
  return { ...contact, value };
}

export function contactNormalizedValue(contact: DiscoveryContact): string {
  if (contact.type === "email") return normalizeEmail(contact.value);
  if (contact.type === "phone") return normalizePhone(contact.value);
  if (contact.type === "social") {
    return `${contact.platform ?? "social"}:${contact.value
      .replace(/^@/, "")
      .toLowerCase()}`;
  }
  return normalizeUrl(contact.url || contact.value);
}
