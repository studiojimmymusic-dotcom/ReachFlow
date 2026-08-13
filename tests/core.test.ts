import { describe, expect, it } from "vitest";
import {
  normalizeEmail,
  normalizeUrl,
  extractEmails,
} from "../src/lib/utils";
import { contactNormalizedValue } from "../src/services/discovery/normalize";
import { computeScore } from "../src/services/ai/qualify";
import { sourcesToProviders } from "../src/lib/discovery/actors";

describe("normalization", () => {
  it("normalizes emails", () => {
    expect(normalizeEmail("  Foo@Gmail.COM ")).toBe("foo@gmail.com");
  });

  it("normalizes urls", () => {
    expect(normalizeUrl("https://www.YouTube.com/channel/ABC/")).toBe(
      "https://www.youtube.com/channel/abc",
    );
  });

  it("extracts emails from text", () => {
    expect(extractEmails("Reach me at hello@artist.ng thanks")).toEqual([
      "hello@artist.ng",
    ]);
  });

  it("builds social contact keys", () => {
    expect(
      contactNormalizedValue({
        type: "social",
        value: "@ProducerX",
        platform: "tiktok",
      }),
    ).toBe("tiktok:producerx");
  });
});

describe("scoring", () => {
  it("weights factors into a 0-100 score", () => {
    const { score, scoreBreakdown } = computeScore({
      relevance: 90,
      location: 80,
      contacts: 90,
      sourceQuality: 70,
      confidence: 95,
    });
    expect(score).toBeGreaterThan(80);
    expect(scoreBreakdown.relevance).toBe(90);
  });
});

describe("discovery sources", () => {
  it("maps UI sources to provider keys", () => {
    expect(sourcesToProviders(["youtube", "tiktok"])).toEqual([
      "youtube_profiles",
      "youtube_email",
      "tiktok_profiles",
      "tiktok_email",
    ]);
  });
});
