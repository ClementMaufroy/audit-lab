import clsx from "clsx";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { updateIdea } from "../../data/ideas";
import { filterIdeas, hasActiveFilters, sortIdeas } from "../../domain/ideaFilters";
import type { Idea, IdeaStatus } from "../../domain/schemas";
import { IDEA_STATUS_LABELS, canChangeIdeaStatusManually } from "../../domain/workflows";
import { Button, ErrorText, PageHeader } from "../../ui/primitives";
import { NewIdeaDialog } from "./NewIdeaDialog";
import { FilterBar } from "./wall/FilterBar";
import { GalleryView } from "./wall/GalleryView";
import { KanbanView } from "./wall/KanbanView";
import { TableView } from "./wall/TableView";
import { useWallState, type WallView } from "./wall/useWallState";

const VIEW_LABELS: Record<WallView, string> = { galerie: "Galerie", kanban: "Kanban", tableau: "Tableau" };

export function IdeasPage() {
  const { uid } = useSession();
  const { ready, ideas, memberById } = useAppData();
  const wall = useWallState();
  const [notice, setNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  const pool = useMemo(() => ideas.filter((i) => (wall.trash ? i.deletedAt !== null : i.deletedAt === null)), [ideas, wall.trash]);
  const kanban = !wall.trash && wall.view === "kanban";
  const shown = useMemo(() => {
    // En Kanban, le statut est donné par les colonnes : le filtre de statut est ignoré.
    const filtered = filterIdeas(pool, kanban ? { ...wall.filters, status: "" } : wall.filters);
    const name = (id: string) => memberById(id)?.displayName ?? "";
    return sortIdeas(filtered, wall.sortKey, wall.sortDir, name);
  }, [pool, kanban, wall.filters, wall.sortKey, wall.sortDir, memberById]);
  const trashCount = ideas.filter((i) => i.deletedAt !== null).length;
  const filtering = hasActiveFilters(wall.filters);
  const view: WallView = wall.trash ? (wall.view === "kanban" ? "galerie" : wall.view) : wall.view;

  const move = async (idea: Idea, to: IdeaStatus) => {
    const verdict = canChangeIdeaStatusManually(idea.status, to);
    if (!verdict.ok) return setNotice({ tone: "error", text: verdict.reason });
    try {
      await updateIdea({ uid }, idea, { status: to }, `a passé en « ${IDEA_STATUS_LABELS[to]} »`);
      setNotice({ tone: "info", text: `${idea.ref} : statut « ${IDEA_STATUS_LABELS[to]} » enregistré.` });
    } catch {
      setNotice({ tone: "error", text: "Le changement de statut n'a pas abouti. Vérifiez votre connexion." });
    }
  };

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title={wall.trash ? "Corbeille" : "Mur d'idées"}
        subtitle={`${shown.length} idée(s) affichée(s) sur ${pool.length}`}
        actions={
          <>
            {!wall.trash && (
              <div role="group" aria-label="Affichage" className="flex gap-1 rounded-xl bg-surface-2 p-1">
                {(Object.keys(VIEW_LABELS) as WallView[]).map((v) => (
                  <button
                    key={v}
                    aria-pressed={view === v}
                    onClick={() => wall.setView(v)}
                    className={clsx("h-9 rounded-[9px] px-3.5 text-[13px] font-semibold", view === v ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}
                  >
                    {VIEW_LABELS[v]}
                  </button>
                ))}
              </div>
            )}
            <Button onClick={() => wall.setTrash(!wall.trash)} aria-pressed={wall.trash}>
              <Trash2 size={15} aria-hidden="true" /> {wall.trash ? "Retour aux idées" : `Corbeille (${trashCount})`}
            </Button>
            {!wall.trash && (
              <Button variant="primary" onClick={wall.openNew}>
                <Plus size={16} aria-hidden="true" /> Proposer une idée
              </Button>
            )}
          </>
        }
      />

      <FilterBar
        filters={wall.filters}
        onChange={wall.setFilters}
        onReset={wall.resetFilters}
        showReset={filtering}
        hideStatus={view === "kanban"}
      />

      {notice && (
        <div className="flex items-start gap-3">
          {notice.tone === "error" ? <ErrorText>{notice.text}</ErrorText> : <p role="status" className="m-0 text-sm text-muted">{notice.text}</p>}
          <button onClick={() => setNotice(null)} className="text-sm font-medium text-link">Masquer</button>
        </div>
      )}

      {!ready && <p className="text-muted">Chargement…</p>}

      {ready && shown.length === 0 && view !== "kanban" && (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          {filtering ? (
            <>
              <div className="font-semibold text-ink">Aucune idée ne correspond à ces filtres</div>
              <Button className="mt-3" onClick={wall.resetFilters}>Réinitialiser les filtres</Button>
            </>
          ) : wall.trash ? "La corbeille est vide." : "Aucune idée pour l'instant. Lancez-vous !"}
        </div>
      )}

      {ready && view === "galerie" && shown.length > 0 && <GalleryView ideas={shown} />}
      {ready && view === "kanban" && <KanbanView ideas={shown} onMove={(i, to) => void move(i, to)} />}
      {ready && view === "tableau" && shown.length > 0 && (
        <TableView ideas={shown} sortKey={wall.sortKey} sortDir={wall.sortDir} onSort={wall.setSort} />
      )}

      {wall.creating && <NewIdeaDialog onClose={wall.closeNew} />}
    </div>
  );
}
