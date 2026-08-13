import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-lg border border-dashed border-stone-300 bg-stone-50/60 px-6 py-10",
        className,
      )}
    >
      <h3 className="text-base font-semibold text-stone-900">{title}</h3>
      <p className="max-w-lg text-sm text-stone-600">{description}</p>
      {action}
    </div>
  );
}
