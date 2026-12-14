import { ExternalLink, Flag, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { changeIdeaList, updateIdea } from "../../data/ideas";
import { addTag, validateDecision, validateLink } from "../../domain/ideas";
import { IDEA_STATUSES, PRIORITIES, type Idea, type IdeaStatus, type Priority } from "../../domain/schemas";
import { IDEA_STATUS_LABELS, PRIORITY_LABELS, canChangeIdeaStatusManually } from "../../domain/workflows";
import { Button, Card, ErrorText, fieldClass } from "../../ui/primitives";

const labelClass = "flex flex-col gap-1 text-xs font-semibold text-muted";
const selectClass = `${fieldClass} h-10 text-[14px] font-normal text-ink`;

export function Classification({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const { modules, auditSteps } = useAppData();
  const actor = { uid };
  const { error, setError, run } = useAction();

  const changeStatus = (to: IdeaStatus) => {
    const verdict = canChangeIdeaStatusManually(idea.status, to);
    if (!verdict.ok) return setError(verdict.reason);
    void run(() => updateIdea(actor, idea, { status: to }, `a passé en « ${IDEA_STATUS_LABELS[to]} »`));
  };

  return (
    <Card className="flex flex-col gap-3.5">
      <h2 className="m-0 text-[15px] font-semibold">Classification</h2>

      <label className={labelClass}>
        Statut
        <select
          className={selectClass}
          value={idea.status}
          disabled={idea.status === "transformed"}
          onChange={(e) => changeStatus(e.target.value as IdeaStatus)}
        >
          {IDEA_STATUSES.filter((s) => s !== "transformed" || idea.status === "transformed").map((s) => (
            <option key={s} value={s}>{IDEA_STATUS_LABELS[s]}</option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Priorité (MoSCoW)
        <select
          className={selectClass}
          value={idea.priority ?? ""}
          onChange={(e) => {
            const p = (e.target.value || null) as Priority | null;
            void run(() => updateIdea(actor, idea, { priority: p }));
          }}
        >
          <option value="">À définir</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
        </select>
      </label>

      <label className={labelClass}>
        Module envisagé
        <select
          className={selectClass}
          value={idea.moduleId ?? ""}
          onChange={(e) => void run(() => updateIdea(actor, idea, { moduleId: e.target.value || null }))}
        >
          <option value="">Non classée</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>

      <label className={labelClass}>
        Étape du processus d'audit
        <select
          className={selectClass}
          value={idea.auditStepId ?? ""}
          onChange={(e) => void run(() => updateIdea(actor, idea, { auditStepId: e.target.value || null }))}
        >
          <option value="">À définir</option>
          {auditSteps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      {modules.length === 0 && (
        <p className="m-0 text-xs text-muted">
          Aucun module pour l'instant : <Link to="/parametres" className="font-semibold text-link">chargez la proposition de départ</Link>.
        </p>
      )}

      {error && <ErrorText>{error}</ErrorText>}

      <DecisionEditor idea={idea} />
      <TagsEditor idea={idea} />
    </Card>
  );
}

function DecisionEditor({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const [needs, setNeeds] = useState(idea.needsDecision);
  const [question, setQuestion] = useState(idea.decisionQuestion);
  const { busy, error, setError, run } = useAction();

  // Suit les modifications faites par un collègue.
  useEffect(() => {
    setNeeds(idea.needsDecision);
    setQuestion(idea.decisionQuestion);
  }, [idea.needsDecision, idea.decisionQuestion]);

  const dirty = needs !== idea.needsDecision || question.trim() !== idea.decisionQuestion;
  const save = () => {
    const v = validateDecision(needs, question);
    if (!v.ok) return setError(v.reason);
    void run(() => updateIdea({ uid }, idea, v.value, v.value.needsDecision && !idea.needsDecision ? "a demandé un arbitrage sur" : undefined));
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3">
      <label className="flex items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" checked={needs} onChange={(e) => setNeeds(e.target.checked)} className="h-4 w-4 accent-[var(--al-accent)]" />
        <Flag size={14} aria-hidden="true" /> Arbitrage requis
      </label>
      {needs && (
        <textarea
          aria-label="Question à trancher"
          rows={2}
          maxLength={1000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Quelle question l'équipe doit-elle trancher ?"
          className={`${fieldClass} resize-y py-2 text-[13px]`}
        />
      )}
      {error && <ErrorText>{error}</ErrorText>}
      {dirty && (
        <Button variant="primary" className="h-9 self-start" onClick={save} disabled={busy}>Enregistrer l'arbitrage</Button>
      )}
    </div>
  );
}

function TagsEditor({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const [draft, setDraft] = useState("");
  const { error, setError, run } = useAction();

  const add = (e: FormEvent) => {
    e.preventDefault();
    const r = addTag(idea.tags, draft);
    if (!r.ok) return setError(r.reason);
    const tag = r.value[r.value.length - 1] as string;
    void run(() => changeIdeaList({ uid }, idea, "tags", tag, true)).then((ok) => ok && setDraft(""));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-semibold text-muted">Mots-clés</div>
      <div className="flex flex-wrap gap-1.5">
        {idea.tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-0.5 pr-1 pl-2.5 text-xs">
            #{t}
            <button
              aria-label={`Retirer le mot-clé ${t}`}
              onClick={() => void run(() => changeIdeaList({ uid }, idea, "tags", t, false))}
              className="rounded-full p-0.5 text-muted hover:text-ink"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
        {idea.tags.length === 0 && <span className="text-[13px] text-muted">Aucun</span>}
      </div>
      <form onSubmit={add} className="flex gap-1.5">
        <input
          aria-label="Nouveau mot-clé"
          value={draft}
          maxLength={41}
          onChange={(e) => { setDraft(e.target.value); setError(null); }}
          placeholder="Ajouter un mot-clé…"
          className={`${fieldClass} h-9 min-w-0 flex-1 text-[13px]`}
        />
        <Button type="submit" className="h-9 px-3" disabled={!draft.trim()}>Ajouter</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

export function LinksEditor({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState(false);
  const { busy, error, setError, run } = useAction();

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const v = validateLink(label, url);
    if (!v.ok) return setError(v.reason);
    if (await run(() => changeIdeaList({ uid }, idea, "links", v.value, true))) {
      setLabel("");
      setUrl("");
      setOpen(false);
    }
  };

  return (
    <Card className="flex flex-col gap-2.5">
      <h2 className="m-0 text-[15px] font-semibold">Documents liés</h2>
      {idea.links.map((l, k) => (
        <div key={`${l.url}-${k}`} className="flex items-center gap-2 text-[13px]">
          <ExternalLink size={14} aria-hidden="true" className="shrink-0 text-link" />
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-link">{l.label}</a>
          <button
            aria-label={`Retirer le lien ${l.label}`}
            onClick={() => void run(() => changeIdeaList({ uid }, idea, "links", l, false))}
            className="rounded p-1 text-muted hover:text-ink"
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      ))}
      {idea.links.length === 0 && <span className="text-[13px] text-muted">Aucun lien pour l'instant (SharePoint, modèle Word…).</span>}
      {open ? (
        <form onSubmit={add} className="flex flex-col gap-2">
          <input aria-label="Libellé du lien" autoFocus value={label} maxLength={200} onChange={(e) => setLabel(e.target.value)} placeholder="Libellé" className={`${fieldClass} h-9 text-[13px]`} />
          <input aria-label="Adresse du lien" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" className={`${fieldClass} h-9 text-[13px]`} />
          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex gap-2">
            <Button type="submit" variant="primary" className="h-9" disabled={busy}>Ajouter le lien</Button>
            <Button type="button" className="h-9" onClick={() => setOpen(false)}>Annuler</Button>
          </div>
        </form>
      ) : (
        <button onClick={() => setOpen(true)} className="self-start text-[13px] font-semibold text-link">+ Ajouter un lien</button>
      )}
    </Card>
  );
}
