import clsx from "clsx";
import type { IdeaStatus, Priority } from "../domain/schemas";
import { IDEA_STATUS_LABELS, PRIORITY_LABELS } from "../domain/workflows";

const STATUS_CLASSES: Record<IdeaStatus, string> = {
  new: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
  clarify: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  validated: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  transformed: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  waiting: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  rejected: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200"
};

const PRIORITY_CLASSES: Record<Priority, string> = {
  must: "text-red-700 dark:text-red-300",
  should: "text-orange-700 dark:text-orange-300",
  could: "text-blue-700 dark:text-blue-300",
  wont: "text-zinc-600 dark:text-zinc-400"
};

export function StatusBadge({ status }: { status: IdeaStatus }) {
  return (
    <span className={clsx("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS_CLASSES[status])}>
      {IDEA_STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: Priority | null }) {
  if (!priority) return <span className="text-muted">Priorité à définir</span>;
  return <span className={clsx("font-semibold", PRIORITY_CLASSES[priority])}>{PRIORITY_LABELS[priority]}</span>;
}

export function ModuleChip({ name, color }: { name: string | undefined; color: string | undefined }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: color ?? "#A1A1AA" }} />
      <span className="truncate">{name ?? "Non classée"}</span>
    </span>
  );
}
