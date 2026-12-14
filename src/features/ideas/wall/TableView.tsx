import { ArrowDown, ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppData } from "../../../app/data";
import type { SortDir, SortKey } from "../../../domain/ideaFilters";
import type { Idea } from "../../../domain/schemas";
import { ModuleChip, PriorityLabel, StatusBadge } from "../../../ui/badges";
import { formatDate } from "../../../ui/format";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "ref", label: "Réf." },
  { key: "title", label: "Titre" },
  { key: "status", label: "Statut" },
  { key: "priority", label: "Priorité" },
  { key: "author", label: "Auteur" },
  { key: "comments", label: "Comm." },
  { key: "created", label: "Créée" }
];

export function TableView({ ideas, sortKey, sortDir, onSort }: { ideas: Idea[]; sortKey: SortKey; sortDir: SortDir; onSort: (k: SortKey) => void }) {
  const { memberById, moduleById } = useAppData();
  const cell = "border-b border-line px-4 py-2.5";
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[920px] border-collapse text-[13px]">
        <thead>
          <tr className="text-left text-muted">
            {COLUMNS.map((c) => {
              const active = sortKey === c.key;
              return (
                <th key={c.key} scope="col" aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"} className={`${cell} p-0 font-semibold`}>
                  <button onClick={() => onSort(c.key)} className="flex h-11 w-full items-center gap-1 px-4 font-semibold text-muted hover:text-ink">
                    {c.label}
                    {active && (sortDir === "asc" ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />)}
                  </button>
                </th>
              );
            })}
            <th scope="col" className={`${cell} font-semibold`}>Module</th>
          </tr>
        </thead>
        <tbody>
          {ideas.map((i) => (
            <tr key={i.id} className="hover:bg-surface-2">
              <td className={`${cell} font-mono text-xs whitespace-nowrap text-muted`}>{i.ref}</td>
              <td className={cell}>
                <Link to={`/idees/${i.id}`} className="font-semibold text-ink no-underline hover:underline">{i.title}</Link>
              </td>
              <td className={cell}><StatusBadge status={i.status} /></td>
              <td className={cell}><PriorityLabel priority={i.priority} /></td>
              <td className={cell}>{memberById(i.createdBy)?.displayName ?? "—"}</td>
              <td className={cell}>{i.commentCount}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(i.createdAt)}</td>
              <td className={cell}><ModuleChip name={moduleById(i.moduleId)?.name} color={moduleById(i.moduleId)?.color} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
