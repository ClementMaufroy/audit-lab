import clsx from "clsx";
import { MessageCircle, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { PriorityLabel, StatusBadge } from "../../ui/badges";
import { formatDate } from "../../ui/format";
import { Button, PageHeader } from "../../ui/primitives";
import { NewIdeaDialog } from "./NewIdeaDialog";

/** Liste provisoire (lot 1). Galerie, Kanban, tableau, recherche et filtres : lot 2. */
export function IdeasPage() {
  const { ready, ideas, memberById } = useAppData();
  const [params, setParams] = useSearchParams();
  const [showTrash, setShowTrash] = useState(false);
  const creating = params.get("nouvelle") === "1";

  const shown = useMemo(
    () => ideas.filter((i) => (showTrash ? i.deletedAt !== null : i.deletedAt === null)).sort((a, b) => b.createdAt - a.createdAt),
    [ideas, showTrash]
  );
  const trashCount = ideas.filter((i) => i.deletedAt !== null).length;
  const activeCount = ideas.length - trashCount;

  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader
        title="Mur d'idées"
        subtitle={`${activeCount} idée(s)`}
        actions={
          <Button variant="primary" onClick={() => setParams({ nouvelle: "1" })}>
            <Plus size={16} aria-hidden="true" /> Proposer une idée
          </Button>
        }
      />

      <div role="group" aria-label="Affichage" className="flex w-fit gap-1 rounded-xl bg-surface-2 p-1">
        {[
          { trash: false, label: "Idées" },
          { trash: true, label: `Corbeille (${trashCount})` }
        ].map((t) => (
          <button
            key={t.label}
            aria-pressed={showTrash === t.trash}
            onClick={() => setShowTrash(t.trash)}
            className={clsx("h-9 rounded-[9px] px-3.5 text-[13px] font-semibold", showTrash === t.trash ? "bg-surface text-ink shadow-sm" : "text-muted")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!ready && <p className="text-muted">Chargement…</p>}

      {ready && shown.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          {showTrash ? "La corbeille est vide." : "Aucune idée pour l'instant. Lancez-vous !"}
        </div>
      )}

      {shown.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {shown.map((idea) => {
            const author = memberById(idea.createdBy);
            return (
              <li key={idea.id}>
                <Link
                  to={`/idees/${idea.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-line bg-surface px-4 py-3 text-ink no-underline hover:border-accent"
                >
                  <span className="font-mono text-xs text-muted">{idea.ref}</span>
                  <span className="min-w-[200px] flex-1 font-semibold">{idea.title}</span>
                  <StatusBadge status={idea.status} />
                  <span className="text-[13px]"><PriorityLabel priority={idea.priority} /></span>
                  <span className="text-[13px] text-muted">{author?.displayName ?? "—"} · {formatDate(idea.createdAt)}</span>
                  <span className="flex items-center gap-1 text-[13px] text-muted" aria-label={`${idea.commentCount} commentaire(s)`}>
                    <MessageCircle size={14} aria-hidden="true" /> {idea.commentCount}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {creating && <NewIdeaDialog onClose={() => setParams({})} />}
    </div>
  );
}
