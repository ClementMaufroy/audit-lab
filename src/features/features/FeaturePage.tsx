import clsx from "clsx";
import { AlertTriangle, CheckCircle2, ChevronLeft, RotateCcw, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import {
  changeFeatureList, changeFeatureStatus, restoreFeature, setCertainty, trashFeature, updateFeature, updateSpecField
} from "../../data/features";
import { blockersOf } from "../../domain/dependencies";
import {
  CERTAINTY_LABELS, FEATURE_STATUS_LABELS, SPEC_LABELS, canChangeFeatureStatus, canValidateSpec, certaintyOf, specCompleteness,
  type CertaintyKey
} from "../../domain/features";
import { CERTAINTIES, FEATURE_STATUSES, SPEC_FIELDS, type Certainty, type Feature, type FeatureStatus } from "../../domain/schemas";
import { FeatureStatusBadge, StatusBadge } from "../../ui/badges";
import { formatDate } from "../../ui/format";
import { Button, Card, ErrorText, fieldClass } from "../../ui/primitives";
import { Discussion } from "../common/Discussion";
import { EditableText } from "../common/EditableText";
import { FeatureDependencies } from "../dependencies/FeatureDependencies";

export function FeaturePage() {
  const { id } = useParams();
  const { ready, featureById } = useAppData();
  const feature = id ? featureById(id) : undefined;
  if (!ready) return <p className="text-muted">Chargement…</p>;
  if (!feature) return <div className="flex flex-col gap-3"><Back /><p>Cette fonctionnalité est introuvable.</p></div>;
  return <FeatureSheet feature={feature} />;
}

function Back() {
  return (
    <Link to="/fonctionnalites" className="flex w-fit items-center gap-1.5 py-2 font-medium text-muted no-underline hover:text-ink">
      <ChevronLeft size={16} aria-hidden="true" /> Retour aux fonctionnalités
    </Link>
  );
}

const CERTAINTY_CLASSES: Record<Certainty, string> = {
  validated: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  hypothesis: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  open: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
};

function CertaintyPicker({ feature, k, label }: { feature: Feature; k: CertaintyKey; label: string }) {
  const { uid } = useSession();
  const { run } = useAction();
  const value = certaintyOf(feature, k);
  return (
    <select
      aria-label={`Niveau de certitude : ${label}`}
      value={value}
      onChange={(e) => void run(() => setCertainty({ uid }, feature, k, e.target.value as Certainty))}
      className={clsx("h-7 rounded-full border-0 px-2.5 text-xs font-semibold", CERTAINTY_CLASSES[value])}
    >
      {CERTAINTIES.map((c) => <option key={c} value={c}>{CERTAINTY_LABELS[c]}</option>)}
    </select>
  );
}

function FeatureSheet({ feature: f }: { feature: Feature }) {
  const { uid } = useSession();
  const actor = { uid };
  const { features, dependencies, memberById } = useAppData();
  const c = specCompleteness(f);
  const validation = canValidateSpec(f);
  const inTrash = f.deletedAt !== null;
  const [confirmTrash, setConfirmTrash] = useState(false);
  const { busy, error, setError, run } = useAction();
  const blockers = blockersOf(f.id, dependencies, features).map((b) => b.ref);

  const move = (to: FeatureStatus) => {
    const v = canChangeFeatureStatus(f, to, blockers);
    if (!v.ok) return setError(v.reason);
    void run(() => changeFeatureStatus(actor, f, to, FEATURE_STATUS_LABELS[to]));
  };

  return (
    <div className="al-fade flex flex-col gap-4">
      <Back />
      {inTrash && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
          <Trash2 size={16} aria-hidden="true" /><span className="flex-1">Cette fonctionnalité est dans la corbeille.</span>
          <Button className="h-9" onClick={() => void run(() => restoreFeature(actor, f))} disabled={busy}><RotateCcw size={14} aria-hidden="true" /> Restaurer</Button>
        </div>
      )}

      <Card className="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
        <div className="min-w-0 flex-[1_1_420px]">
          <div className="flex items-center gap-2.5"><span className="font-mono text-xs text-muted">{f.ref}</span><FeatureStatusBadge status={f.status} /></div>
          <div className="mt-2 mb-1.5">
            <EditableText label="Intitulé" value={f.title} multiline={false} required maxLength={200} onSave={(title) => updateFeature(actor, f, { title })}
              display={<h1 className="m-0 text-[26px] leading-tight font-bold tracking-tight">{f.title}</h1>} />
          </div>
          <div className="text-[13px] text-muted">
            Créée par {memberById(f.createdBy)?.displayName ?? "un membre"} · {formatDate(f.createdAt)}
            {f.status === "done" && f.validatedBy && <> · <strong className="text-emerald-700 dark:text-emerald-300">validée terminée par {memberById(f.validatedBy)?.displayName ?? "un membre"}</strong></>}
          </div>
        </div>
        <label className="flex min-w-[220px] flex-col gap-1 text-xs font-semibold text-muted">
          Statut
          <select value={f.status} onChange={(e) => move(e.target.value as FeatureStatus)} className={`${fieldClass} h-10 text-[14px] font-normal text-ink`}>
            {FEATURE_STATUSES.map((s) => <option key={s} value={s}>{FEATURE_STATUS_LABELS[s]}</option>)}
          </select>
        </label>
      </Card>
      {error && <ErrorText>{error}</ErrorText>}
      {blockers.length > 0 && (
        <p role="status" className="m-0 flex items-center gap-2 text-[13px] text-warn-ink"><AlertTriangle size={15} aria-hidden="true" />Nécessite des fonctionnalités pas encore prêtes : {blockers.join(", ")}.</p>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5">
          <Card className="flex flex-col gap-2 py-3.5">
            <div className="flex items-center gap-3.5">
              <span className="text-[13px] font-semibold">Complétude de la spécification</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Complétude">
                <div className={clsx("h-full rounded-full", c.percent === 100 ? "bg-emerald-500" : "bg-accent")} style={{ width: `${c.percent}%` }} />
              </div>
              <span className="text-[13px] text-muted">{c.filled} / {c.total}</span>
            </div>
            {c.missing.length > 0 && <div className="text-xs text-muted">À compléter : {c.missing.join(", ")}.</div>}
            <div className={clsx("text-xs font-medium", validation.ok ? "text-emerald-700 dark:text-emerald-300" : "text-muted")}>
              {validation.ok ? "Prête à être validée." : `Pour valider la spécification : ${validation.reasons.join(", ")}.`}
            </div>
          </Card>

          <Card>
            <h2 className="mt-0 mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Description</h2>
            <EditableText label="Description" value={f.description} maxLength={5000} onSave={(description) => updateFeature(actor, f, { description })} />
          </Card>

          {SPEC_FIELDS.map((k) => (
            <Card key={k}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-xs font-semibold tracking-wider text-muted uppercase">{SPEC_LABELS[k].label}</h2>
                <CertaintyPicker feature={f} k={k} label={SPEC_LABELS[k].label} />
              </div>
              <EditableText label={SPEC_LABELS[k].label} value={f.spec[k]} maxLength={8000} emptyHint={`À compléter — ${SPEC_LABELS[k].hint}`} onSave={(v) => updateSpecField(actor, f, k, v)} />
            </Card>
          ))}

          <NeededData feature={f} />
          <AcceptanceCriteria feature={f} />
          <Discussion target={{ kind: "feature", id: f.id, title: f.title, commentCount: f.commentCount }} />
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          <Links feature={f} />
          <FeatureDependencies feature={f} />
          {f.status === "inTest" && (
            <Card className="flex flex-col gap-2 border-emerald-300 dark:border-emerald-800">
              <h2 className="m-0 text-[15px] font-semibold">Validation</h2>
              <p className="m-0 text-[13px] text-muted">Une fois les critères d'acceptation vérifiés en test, validez la fonctionnalité comme terminée. Votre nom est enregistré.</p>
              <Button variant="primary" className="h-10 self-start" disabled={busy} onClick={() => move("done")}><CheckCircle2 size={16} aria-hidden="true" /> Valider : terminée</Button>
            </Card>
          )}
          {!inTrash && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmTrash ? (
                <>
                  <span className="text-[13px]">Mettre à la corbeille ?</span>
                  <Button className="h-9" onClick={() => void run(() => trashFeature(actor, f))} disabled={busy}>Confirmer</Button>
                  <Button variant="ghost" className="h-9" onClick={() => setConfirmTrash(false)}>Annuler</Button>
                </>
              ) : (
                <Button variant="ghost" className="h-9 px-2" onClick={() => setConfirmTrash(true)}><Trash2 size={14} aria-hidden="true" /> Mettre à la corbeille</Button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function NeededData({ feature: f }: { feature: Feature }) {
  const { uid } = useSession();
  const { objects, moduleById } = useAppData();
  const { error, run } = useAction();
  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xs font-semibold tracking-wider text-muted uppercase">Données nécessaires</h2>
        <CertaintyPicker feature={f} k="objectIds" label="Données nécessaires" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {objects.map((o) => {
          const on = f.objectIds.includes(o.id);
          return (
            <button key={o.id} aria-pressed={on} title={`Source : ${moduleById(o.sourceModuleId)?.name ?? "?"}`}
              onClick={() => void run(() => changeFeatureList({ uid }, f, "objectIds", o.id, !on))}
              className={clsx("h-7 rounded-full px-2.5 text-xs font-semibold", on ? "border border-accent bg-accent text-accent-ink" : "border border-dashed border-line text-muted")}>
              {o.name}
            </button>
          );
        })}
        {objects.length === 0 && <Link to="/parametres" className="text-xs font-semibold text-link">Définir les objets métier</Link>}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

function AcceptanceCriteria({ feature: f }: { feature: Feature }) {
  const { uid } = useSession();
  const [draft, setDraft] = useState("");
  const { busy, error, run } = useAction();
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (await run(() => changeFeatureList({ uid }, f, "acceptanceCriteria", draft.trim(), true))) setDraft("");
  };
  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xs font-semibold tracking-wider text-muted uppercase">Critères d'acceptation</h2>
        <CertaintyPicker feature={f} k="acceptanceCriteria" label="Critères d'acceptation" />
      </div>
      <p className="m-0 text-xs text-muted">Une phrase vérifiable par critère, ex. : « Le rapport reprend tous les constats validés, dans l'ordre du programme. »</p>
      <ol className="m-0 flex flex-col gap-1.5 pl-5 text-[14px]">
        {f.acceptanceCriteria.map((a) => (
          <li key={a}>
            <span className="flex items-start gap-2">
              <span className="flex-1">{a}</span>
              <button aria-label={`Retirer le critère ${a}`} onClick={() => void run(() => changeFeatureList({ uid }, f, "acceptanceCriteria", a, false))} className="rounded p-1 text-muted hover:text-ink"><X size={13} aria-hidden="true" /></button>
            </span>
          </li>
        ))}
      </ol>
      {f.acceptanceCriteria.length === 0 && <span className="text-[13px] text-muted">Aucun critère pour l'instant.</span>}
      <form onSubmit={add} className="flex gap-1.5">
        <input aria-label="Nouveau critère d'acceptation" value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} placeholder="Ajouter un critère…" className={`${fieldClass} h-10 min-w-0 flex-1`} />
        <Button type="submit" className="h-10" disabled={busy || !draft.trim()}>Ajouter</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

function Links({ feature: f }: { feature: Feature }) {
  const { uid } = useSession();
  const actor = { uid };
  const { ideas, modules, screens, moduleById, auditSteps } = useAppData();
  const { error, run } = useAction();
  const origins = f.ideaIds.map((id) => ideas.find((i) => i.id === id)).filter((i) => i !== undefined);
  const available = ideas.filter((i) => i.deletedAt === null && !f.ideaIds.includes(i.id));
  const label = "flex flex-col gap-1 text-xs font-semibold text-muted";
  const select = `${fieldClass} h-10 text-[14px] font-normal text-ink`;
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="m-0 text-[15px] font-semibold">Rattachements</h2>
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted">Idées d'origine</div>
        <div className="flex flex-col gap-1.5">
          {origins.map((i) => (
            <div key={i.id} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-[13px]">
              <Link to={`/idees/${i.id}`} className="min-w-0 flex-1 truncate font-medium text-link">{i.ref} — {i.title}</Link>
              <StatusBadge status={i.status} />
              <button aria-label={`Détacher l'idée ${i.ref}`} onClick={() => void run(() => changeFeatureList(actor, f, "ideaIds", i.id, false))} className="rounded p-1 text-muted hover:text-ink"><X size={12} aria-hidden="true" /></button>
            </div>
          ))}
          {origins.length === 0 && <span className="text-[13px] text-muted">Aucune.</span>}
          <select aria-label="Rattacher une idée" value="" onChange={(e) => e.target.value && void run(() => changeFeatureList(actor, f, "ideaIds", e.target.value, true))} className={`${fieldClass} h-9 border-dashed text-[13px]`}>
            <option value="">+ Rattacher une idée…</option>
            {available.map((i) => <option key={i.id} value={i.id}>{i.ref} — {i.title}</option>)}
          </select>
        </div>
      </div>
      <label className={label}>
        Module principal
        <select className={select} value={f.primaryModuleId ?? ""} onChange={(e) => void run(() => updateFeature(actor, f, { primaryModuleId: e.target.value || null, moduleIds: f.moduleIds.filter((m) => m !== e.target.value) }))}>
          <option value="">À définir</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted">Autres modules impactés</div>
        <div className="flex flex-wrap gap-1.5">
          {modules.filter((m) => m.id !== f.primaryModuleId).map((m) => {
            const on = f.moduleIds.includes(m.id);
            return (
              <button key={m.id} aria-pressed={on} onClick={() => void run(() => changeFeatureList(actor, f, "moduleIds", m.id, !on))}
                className="h-7 rounded-full px-2.5 text-xs font-semibold"
                style={on ? { background: m.color, color: "#fff", border: `1px solid ${m.color}` } : { border: "1px dashed var(--al-line)", color: "var(--al-muted)" }}>
                {m.name}
              </button>
            );
          })}
        </div>
      </div>
      <label className={label}>
        Étape du processus d'audit
        <select className={select} value={f.auditStepId ?? ""} onChange={(e) => void run(() => updateFeature(actor, f, { auditStepId: e.target.value || null }))}>
          <option value="">À définir</option>
          {auditSteps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className={label}>
        Écran concerné
        <select className={select} value={f.screenId ?? ""} onChange={(e) => void run(() => updateFeature(actor, f, { screenId: e.target.value || null }))}>
          <option value="">Aucun / à définir</option>
          {screens.map((s) => <option key={s.id} value={s.id}>{s.name}{s.moduleId ? ` (${moduleById(s.moduleId)?.name ?? ""})` : ""}</option>)}
        </select>
      </label>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}
