import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  DRAFT: "bg-stone-100 text-stone-700",
  DISCOVERING: "bg-amber-100 text-amber-800",
  READY_FOR_REVIEW: "bg-sky-100 text-sky-800",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  PAUSED: "bg-orange-100 text-orange-800",
  COMPLETED: "bg-stone-200 text-stone-700",
  ARCHIVED: "bg-stone-100 text-stone-500",
  GENERATING: "bg-amber-100 text-amber-800",
  GENERATED: "bg-sky-100 text-sky-800",
  PENDING_REVIEW: "bg-violet-100 text-violet-800",
  EDITED: "bg-indigo-100 text-indigo-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-stone-200 text-stone-600",
  QUEUED: "bg-cyan-100 text-cyan-800",
  SENDING: "bg-amber-100 text-amber-800",
  SENT: "bg-emerald-100 text-emerald-800",
  FAILED: "bg-red-100 text-red-800",
  BOUNCED: "bg-red-100 text-red-800",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium tracking-wide",
        tones[status] ?? "bg-stone-100 text-stone-700",
        className,
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
