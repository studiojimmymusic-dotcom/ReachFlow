"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import {
  setMessageStatusAction,
  updateMessageAction,
  regenerateMessageAction,
} from "@/services/campaigns/actions";

export function MessageReviewCard({
  message,
  prospectName,
  email,
}: {
  message: {
    id: string;
    status: string;
    subject: string | null;
    body: string;
    validation_result?: unknown;
  };
  prospectName: string;
  email?: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(message.subject ?? "");
  const [body, setBody] = useState(message.body);
  const [pending, startTransition] = useTransition();
  const validation = message.validation_result as
    | { ok?: boolean; issues?: string[] }
    | undefined;

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium text-stone-900">{prospectName}</p>
          <p className="text-sm text-stone-500">{email ?? "No email"}</p>
        </div>
        <StatusBadge status={message.status} />
      </div>

      <div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
        {editing ? (
          <>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[180px]"
            />
          </>
        ) : (
          <>
            <p className="text-sm">
              <span className="text-stone-500">Subject:</span>{" "}
              <span className="font-medium">{message.subject}</span>
            </p>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-stone-800">
              {message.body}
            </pre>
          </>
        )}
      </div>

      {validation && validation.ok === false ? (
        <div className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Validation issues: {(validation.issues ?? []).join("; ") || "Needs review"}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {editing ? (
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const fd = new FormData();
                fd.set("subject", subject);
                fd.set("body", body);
                await updateMessageAction(message.id, fd);
                setEditing(false);
                router.refresh();
              })
            }
          >
            Save edits
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await regenerateMessageAction(message.id);
              router.refresh();
            })
          }
        >
          Regenerate
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await setMessageStatusAction(message.id, "REJECTED");
              router.refresh();
            })
          }
        >
          Skip
        </Button>
        <Button
          size="sm"
          disabled={pending || !email}
          onClick={() =>
            startTransition(async () => {
              await setMessageStatusAction(message.id, "APPROVED");
              router.refresh();
            })
          }
        >
          Approve
        </Button>
      </div>
    </div>
  );
}
