"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { launchOutboxAction } from "@/services/campaigns/actions";

export function LaunchOutboxButton({
  campaignId,
  approvedCount,
}: {
  campaignId: string;
  approvedCount: number;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (approvedCount === 0) return null;

  if (!confirming) {
    return (
      <Button onClick={() => setConfirming(true)}>
        Review launch ({approvedCount})
      </Button>
    );
  }

  return (
    <div className="rounded-lg border border-stone-300 bg-stone-50 p-4">
      <p className="text-sm text-stone-800">
        You&apos;re about to send {approvedCount} approved messages.
      </p>
      <div className="mt-3 flex gap-2">
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await launchOutboxAction(campaignId);
              setConfirming(false);
              router.refresh();
            })
          }
        >
          {pending
            ? "Launching…"
            : `Send ${approvedCount} approved messages`}
        </Button>
      </div>
    </div>
  );
}
