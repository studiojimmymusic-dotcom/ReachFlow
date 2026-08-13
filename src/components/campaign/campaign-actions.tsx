"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  startDiscoveryAction,
  generateMessagesAction,
  setCampaignStatusAction,
  launchOutboxAction,
} from "@/services/campaigns/actions";

export function CampaignActions({
  campaign,
}: {
  campaign: {
    id: string;
    status: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap gap-2">
      {["DRAFT", "READY_FOR_REVIEW", "PAUSED", "COMPLETED"].includes(
        campaign.status,
      ) ? (
        <Button
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await startDiscoveryAction(campaign.id);
              router.refresh();
            })
          }
        >
          Find prospects
        </Button>
      ) : null}

      {campaign.status === "DISCOVERING" ? (
        <Button variant="secondary" disabled>
          Discovering…
        </Button>
      ) : null}

      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await generateMessagesAction(campaign.id);
            router.refresh();
          })
        }
      >
        Generate emails
      </Button>

      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await launchOutboxAction(campaign.id);
            router.refresh();
          })
        }
      >
        Launch approved
      </Button>

      {campaign.status === "ACTIVE" ? (
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await setCampaignStatusAction(campaign.id, "PAUSED");
              router.refresh();
            })
          }
        >
          Pause
        </Button>
      ) : null}

      {campaign.status === "PAUSED" ? (
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await setCampaignStatusAction(campaign.id, "ACTIVE");
              router.refresh();
            })
          }
        >
          Resume
        </Button>
      ) : null}
    </div>
  );
}
