"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { toggleProspectSelectionAction } from "@/services/campaigns/actions";

type Contact = {
  type: string;
  value: string;
  platform?: string | null;
  url?: string | null;
};

type Source = {
  source: string;
  source_url?: string | null;
};

export function ProspectRow({
  campaignProspectId,
  selected,
  prospect,
}: {
  campaignProspectId: string;
  selected: boolean;
  prospect: {
    id: string;
    display_name: string;
    summary?: string | null;
    score?: number | null;
    category?: string | null;
    location_guess?: string | null;
    genres?: string[] | null;
    is_relevant?: boolean | null;
    personalization_facts?: Array<{ fact: string }> | null;
    prospect_contacts?: Contact[] | null;
    prospect_sources?: Source[] | null;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const contacts = prospect.prospect_contacts ?? [];
  const sources = prospect.prospect_sources ?? [];
  const email = contacts.find((c) => c.type === "email");
  const socials = contacts.filter((c) => c.type === "social");

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-stone-900">
              {prospect.display_name}
            </h3>
            {prospect.score != null ? (
              <span className="rounded bg-stone-900 px-2 py-0.5 text-xs font-medium text-white">
                AI SCORE {prospect.score}
              </span>
            ) : null}
            {prospect.is_relevant === false ? (
              <StatusBadge status="REJECTED" />
            ) : null}
            {!email ? (
              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                no email
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-stone-600">
            {[prospect.category, prospect.location_guess, ...(prospect.genres ?? [])]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {prospect.summary ? (
            <p className="mt-2 line-clamp-2 text-sm text-stone-500">
              {prospect.summary}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-stone-600">
            {email ? <span>{email.value}</span> : null}
            {socials.map((s) => (
              <a
                key={`${s.platform}-${s.value}`}
                href={s.url ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {s.platform ?? "profile"}
              </a>
            ))}
            {sources[0]?.source_url ? (
              <a
                href={sources[0].source_url}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                View source
              </a>
            ) : null}
          </div>
          {(prospect.personalization_facts ?? []).length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-stone-500">
              {(prospect.personalization_facts ?? []).slice(0, 3).map((f) => (
                <li key={f.fact}>{f.fact}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <Button
          size="sm"
          variant={selected ? "default" : "outline"}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await toggleProspectSelectionAction(
                campaignProspectId,
                !selected,
              );
              router.refresh();
            })
          }
        >
          {selected ? "Selected" : "Select"}
        </Button>
      </div>
    </div>
  );
}
