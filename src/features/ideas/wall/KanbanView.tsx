import {
  DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent
} from "@dnd-kit/core";
import clsx from "clsx";
import { GripVertical, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppData } from "../../../app/data";
import { IDEA_STATUSES, type Idea, type IdeaStatus } from "../../../domain/schemas";
import { IDEA_STATUS_LABELS } from "../../../domain/workflows";
import { ModuleChip, StatusBadge } from "../../../ui/badges";
import { CardFooter } from "./IdeaCardParts";

/** Kanban par statut. Le déplacement passe par la poignée (souris, doigt ou clavier). */
export function KanbanView({ ideas, onMove }: { ideas: Idea[]; onMove: (idea: Idea, to: IdeaStatus) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor));
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const title = (id: string | number) => byId.get(String(id))?.title ?? "l'idée";
  const column = (id: string | number | undefined) => (id ? IDEA_STATUS_LABELS[id as IdeaStatus] : "");

  const onDragEnd = (e: DragEndEvent) => {
    const idea = byId.get(String(e.active.id));
    const to = e.over?.id as IdeaStatus | undefined;
    if (idea && to && to !== idea.status) onMove(idea, to);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "Appuyez sur Espace pour saisir la carte, les flèches pour la déplacer, Espace pour la déposer, Échap pour annuler." },
        announcements: {
          onDragStart: ({ active }) => `« ${title(active.id)} » saisie.`,
          onDragOver: ({ active, over }) => (over ? `« ${title(active.id)} » au-dessus de la colonne ${column(over.id)}.` : `« ${title(active.id)} » hors des colonnes.`),
          onDragEnd: ({ active, over }) => (over ? `« ${title(active.id)} » déposée dans ${column(over.id)}.` : "Déplacement annulé."),
          onDragCancel: () => "Déplacement annulé."
        }
      }}
    >
      <p className="-mt-2 mb-0 text-[13px] text-muted">Glissez une carte par sa poignée pour changer son statut.</p>
      <div className="flex items-start gap-3 overflow-x-auto pb-2.5">
        {IDEA_STATUSES.map((s) => (
          <Column key={s} status={s} ideas={ideas.filter((i) => i.status === s)} />
        ))}
      </div>
    </DndContext>
  );
}

function Column({ status, ideas }: { status: IdeaStatus; ideas: Idea[] }) {
  const locked = status === "transformed";
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: locked });
  return (
    <section
      ref={setNodeRef}
      aria-label={IDEA_STATUS_LABELS[status]}
      className={clsx(
        "flex w-[272px] shrink-0 flex-col gap-2 rounded-2xl p-2.5 transition-colors",
        isOver ? "bg-accent-soft outline-2 outline-accent outline-dashed" : "bg-surface-2"
      )}
    >
      <div className="flex items-center gap-2 px-1 pt-1">
        <StatusBadge status={status} />
        <span className="text-[13px] font-semibold text-muted">{ideas.length}</span>
      </div>
      {locked && (
        <div className="flex items-start gap-1.5 px-1 text-xs text-muted">
          <Lock size={12} aria-hidden="true" className="mt-0.5 shrink-0" /> Uniquement via l'action « Transformer en fonctionnalités », sur la fiche d'une idée validée
        </div>
      )}
      {ideas.map((i) => <KanbanCard key={i.id} idea={i} />)}
      {ideas.length === 0 && (
        <div className="rounded-xl border border-dashed border-line px-2.5 py-4 text-center text-xs text-muted">
          {locked ? "—" : "Déposez une idée ici"}
        </div>
      )}
    </section>
  );
}

function KanbanCard({ idea }: { idea: Idea }) {
  const { memberById, moduleById } = useAppData();
  const mod = moduleById(idea.moduleId);
  const locked = idea.status === "transformed";
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: idea.id, disabled: locked });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx("flex gap-1.5 rounded-xl border border-line bg-surface p-2.5", isDragging && "relative z-10 shadow-xl")}
    >
      {!locked && (
        <button
          {...listeners}
          {...attributes}
          aria-label={`Déplacer ${idea.ref}`}
          className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-ink active:cursor-grabbing"
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <ModuleChip name={mod?.name} color={mod?.color} />
        <Link to={`/idees/${idea.id}`} className="leading-snug font-semibold text-ink no-underline hover:underline">{idea.title}</Link>
        {idea.needsDecision && <span className="text-xs font-semibold text-warn-ink">Arbitrage requis</span>}
        <CardFooter idea={idea} author={memberById(idea.createdBy)} compact />
      </div>
    </div>
  );
}
