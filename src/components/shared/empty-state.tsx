import type { LucideIcon } from "lucide-react";

/** Friendly message for an empty page: what it's for and how to start. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line bg-surface px-6 py-14 text-center">
      <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-white text-brand shadow-soft">
        <Icon className="size-8" aria-hidden />
      </div>
      <h2 className="text-xl font-bold">{title}</h2>
      {children && <div className="mt-2 max-w-lg text-base text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
