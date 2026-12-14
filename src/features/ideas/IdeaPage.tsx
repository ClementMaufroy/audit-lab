import clsx from "clsx";
import { ChevronLeft, Eye, Flag, Heart, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { restoreIdea, toggleReaction, trashIdea, updateIdea } from "../../data/ideas";
import { announcePresence, subscribePresence } from "../../data/presence";
import { activeViewers } from "../../domain/ideaFilters";
import { IDEA_SECTIONS, ideaCompleteness } from "../../domain/ideas";
import type { Idea, Presence } from "../../domain/schemas";
import { FeatureStatusBadge, ModuleChip, StatusBadge } from "../../ui/badges";
import { formatDate } from "../../ui/format";
import { Avatar, Button, Card, ErrorText } from "../../ui/primitives";
import { Classification, LinksEditor } from "./Classification";
import { ConcernedData } from "./ConcernedData";
import { TransformDialog } from "./TransformDialog";
import { Discussion } from "../common/Discussion";
import { EditableText } from "../common/EditableText";

export function IdeaPage() {
  const { id } = useParams();
  const { ready, ideas } = useAppData();
  const idea = ideas.find((i) => i.id === id);

  if (!ready) return <p className="text-muted">Chargement…</p>;
  if (!idea) {
    return (
      <div className="flex flex-col gap-3">
        <BackLink />
        <p>Cette idée est introuvable.</p>
      </div>
    );
  }
  return <IdeaSheet idea={idea} />;
}

function BackLink() {
  return (
    <Link to="/idees" className="flex w-fit items-center gap-1.5 py-2 font-medium text-muted no-underline hover:text-ink">
      <ChevronLeft size={16} aria-hidden="true" /> Retour au mur d'idées
    </Link>
  );
}

function IdeaSheet({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const { memberById, moduleById } = useAppData();
  const actor = { uid };
  const author = memberById(idea.createdBy);
  const completeness = ideaCompleteness(idea);
  const supporters = Object.keys(idea.reactions).map((r) => memberById(r)?.displayName ?? "un membre");
  const reacted = idea.reactions[uid] === true;
  const inTrash = idea.deletedAt !== null;
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [transforming, setTransforming] = useState(false);
  const { busy, error, run } = useAction();
  const { features } = useAppData();
  const born = features.filter((f) => f.deletedAt === null && f.ideaIds.includes(idea.id));
  const viewers = usePresence(idea.id, uid).map((v) => memberById(v)?.displayName ?? "Un membre");

  return (
    <div className="al-fade flex flex-col gap-4">
      <BackLink />

      {viewers.length > 0 && (
        <p role="status" className="m-0 flex items-center gap-2 text-[13px] text-muted">
          <Eye size={15} aria-hidden="true" />
          {viewers.join(" et ")} {viewers.length > 1 ? "consultent" : "consulte"} aussi cette fiche : enregistrez vos modifications rubrique par rubrique.
        </p>
      )}

      {inTrash && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
          <Trash2 size={16} aria-hidden="true" />
          <span className="flex-1">Cette idée est dans la corbeille.</span>
          <Button className="h-9" onClick={() => void run(() => restoreIdea(actor, idea))} disabled={busy}>
            <RotateCcw size={14} aria-hidden="true" /> Restaurer
          </Button>
        </div>
      )}

      <Card className="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
        <div className="min-w-0 flex-[1_1_420px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs text-muted">{idea.ref}</span>
            <StatusBadge status={idea.status} />
            <ModuleChip name={moduleById(idea.moduleId)?.name} color={moduleById(idea.moduleId)?.color} />
          </div>
          <div className="mt-2 mb-1.5">
            <EditableText
              label="Titre"
              value={idea.title}
              multiline={false}
              required
              maxLength={200}
              onSave={(title) => updateIdea(actor, idea, { title })}
              display={<h1 className="m-0 text-[26px] leading-tight font-bold tracking-tight">{idea.title}</h1>}
            />
          </div>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <Avatar name={author?.displayName ?? "?"} color={author?.color ?? "#71717A"} size={22} />
            Proposée par {author?.displayName ?? "un membre"} · {formatDate(idea.createdAt)}
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {supporters.length > 0 && <span className="text-xs text-muted">Soutenue par {supporters.join(", ")}</span>}
          <button
            aria-pressed={reacted}
            aria-label="Soutenir cette idée"
            onClick={() => void run(() => toggleReaction(actor, idea))}
            className={clsx(
              "flex h-10 items-center gap-2 rounded-full border px-3.5 font-semibold",
              reacted ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300" : "border-line bg-surface text-ink"
            )}
          >
            <Heart size={16} aria-hidden="true" fill={reacted ? "currentColor" : "none"} /> {supporters.length}
          </button>
        </div>
      </Card>
      {error && <ErrorText>{error}</ErrorText>}

      {idea.needsDecision && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 dark:border-amber-800 dark:bg-amber-950/40">
          <Flag size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-warn-ink" />
          <div>
            <div className="font-semibold text-warn-ink">Arbitrage requis</div>
            <div className="text-[13px]">{idea.decisionQuestion}</div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5">
          <Card className="flex items-center gap-3.5 py-3.5">
            <span className="text-[13px] font-semibold">Complétude de la fiche</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={completeness.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Complétude">
              <div className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400" style={{ width: `${completeness.percent}%` }} />
            </div>
            <span className="text-[13px] text-muted">{completeness.filled} / {completeness.total} rubriques</span>
          </Card>

          {IDEA_SECTIONS.map((s) => (
            <Card key={s.field}>
              <h2 className="mt-0 mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{s.label}</h2>
              <EditableText
                label={s.label}
                value={idea[s.field]}
                maxLength={5000}
                onSave={(v) => updateIdea(actor, idea, { [s.field]: v } as Partial<Idea>)}
              />
            </Card>
          ))}

          <Discussion target={{ kind: "idea", id: idea.id, title: idea.title, commentCount: idea.commentCount }} />
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          <Classification idea={idea} />
          <ConcernedData idea={idea} />
          <LinksEditor idea={idea} />
          <Card className="flex flex-col gap-2.5">
            <h2 className="m-0 text-[15px] font-semibold">Fonctionnalités issues de cette idée</h2>
            {born.map((f) => (
              <Link key={f.id} to={`/fonctionnalites/${f.id}`} className="flex items-center justify-between gap-2 rounded-[10px] border border-line px-2.5 py-2 text-[13px] text-ink no-underline hover:border-accent">
                <span className="min-w-0 truncate font-medium">{f.ref} — {f.title}</span>
                <FeatureStatusBadge status={f.status} />
              </Link>
            ))}
            {born.length === 0 && <p className="m-0 text-[13px] text-muted">Aucune pour l'instant.</p>}
            {!inTrash && (idea.status === "validated" || idea.status === "transformed") ? (
              <Button variant={idea.status === "validated" ? "primary" : "secondary"} className="h-10" onClick={() => setTransforming(true)}>
                {idea.status === "validated" ? "Transformer en fonctionnalités" : "Ajouter des fonctionnalités"}
              </Button>
            ) : (
              <p className="m-0 text-xs text-muted">La transformation est possible une fois le statut « Besoin validé » atteint.</p>
            )}
          </Card>
          {transforming && <TransformDialog idea={idea} onClose={() => setTransforming(false)} />}
          {!inTrash && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmTrash ? (
                <>
                  <span className="text-[13px]">Mettre cette idée à la corbeille ?</span>
                  <Button className="h-9" onClick={() => void run(() => trashIdea(actor, idea))} disabled={busy}>Confirmer</Button>
                  <Button variant="ghost" className="h-9" onClick={() => setConfirmTrash(false)}>Annuler</Button>
                </>
              ) : (
                <Button variant="ghost" className="h-9 px-2" onClick={() => setConfirmTrash(true)}>
                  <Trash2 size={14} aria-hidden="true" /> Mettre à la corbeille
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Signale sa présence sur la fiche et renvoie les collègues présents (signal renouvelé toutes les 45 s). */
function usePresence(ideaId: string, uid: string): string[] {
  const [presences, setPresences] = useState<Presence[]>([]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => subscribePresence(setPresences), []);
  useEffect(() => {
    announcePresence(uid, ideaId);
    const beat = setInterval(() => {
      announcePresence(uid, ideaId);
      setNow(Date.now());
    }, 45_000);
    return () => {
      clearInterval(beat);
      announcePresence(uid, null);
    };
  }, [ideaId, uid]);
  return activeViewers(presences, ideaId, uid, Math.max(now, ...presences.map((p) => p.at)));
}
