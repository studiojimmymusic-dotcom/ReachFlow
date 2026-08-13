"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCampaignAction } from "@/services/campaigns/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function NewCampaignPage() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>(["youtube", "tiktok"]);

  function toggleSource(source: string) {
    setSources((prev) =>
      prev.includes(source)
        ? prev.filter((s) => s !== source)
        : [...prev, source],
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-stone-900">New campaign</h1>
        <p className="mt-1 text-sm text-stone-600">
          Define who you want to reach and how you&apos;ll introduce yourself.
        </p>
      </div>

      <form
        className="space-y-5 rounded-xl border border-stone-200 bg-white p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          sources.forEach((s) => formData.append("sources", s));
          startTransition(async () => {
            try {
              setError(null);
              const { id } = await createCampaignAction(formData);
              router.push(`/app/campaigns/${id}`);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to create");
            }
          });
        }}
      >
        <Field label="Campaign name" name="name" required placeholder="Nigerian Afrobeats Producers" />
        <Field label="Target" name="target" required placeholder="Afrobeats music producers" />
        <Field label="Location" name="location" required placeholder="Lagos, Nigeria" />
        <div className="space-y-2">
          <Label htmlFor="pitch">Pitch</Label>
          <Textarea
            id="pitch"
            name="pitch"
            required
            placeholder="FELAR lets producers sell beats and get paid without relying on PayPal."
          />
        </div>
        <Field label="CTA" name="cta" required placeholder="Create a free FELAR producer account" />
        <Field label="Tone" name="tone" defaultValue="Casual, personal, concise" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Target count" name="targetCount" type="number" defaultValue="50" />
          <Field label="Daily send limit" name="dailyLimit" type="number" defaultValue="30" />
        </div>

        <div className="space-y-2">
          <Label>Discovery sources</Label>
          <div className="flex gap-4 text-sm">
            {["youtube", "tiktok"].map((source) => (
              <label key={source} className="flex items-center gap-2 capitalize">
                <input
                  type="checkbox"
                  checked={sources.includes(source)}
                  onChange={() => toggleSource(source)}
                />
                {source}
              </label>
            ))}
          </div>
        </div>

        {error ? <p className="text-sm text-red-700">{error}</p> : null}

        <Button type="submit" disabled={pending || sources.length === 0}>
          {pending ? "Creating..." : "Create campaign"}
        </Button>
      </form>
    </div>
  );
}

function Field(
  props: React.InputHTMLAttributes<HTMLInputElement> & { label: string },
) {
  const { label, id, ...rest } = props;
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input id={inputId} {...rest} />
    </div>
  );
}
