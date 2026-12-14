import clsx from "clsx";
import { AlertTriangle, MessageCircle, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { createFeature } from "../../data/features";
import { FEATURE_STATUS_LABELS, openPoints, specCompleteness } from "../../domain/features";
import { fold } from "../../domain/ideas";
import { FEATURE_STATUSES, type FeatureStatus } from "../../domain/schemas";
import { FeatureStatusBadge, ModuleChip } from "../../ui/badges";
import { Button, ErrorText, Modal, PageHeader, fieldClass } from "../../ui/primitives";

export function FeaturesPage() {
  const { ready, features, modules, moduleById, ideas, auditSteps } = useAppData();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const status = (params.get("statut") ?? "") as FeatureStatus | "";
  const moduleId = params.get("module") ?? "";
  const stepId = params.get("etape") ?? "";
  const trash = params.get("corbeille") === "1";
  const [creating, setCreating] = useState(false);
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });

  const pool = features.filter((f) => (trash ? f.deletedAt !== null : f.deletedAt === null));
  const shown = useMemo(
    () => pool.filter((f) =>
      (!q.trim() || fold(`${f.ref} ${f.title} ${f.description}`).includes(fold(q.trim()))) &&
      (!status || f.status === status) &&
      (!moduleId || (moduleId === "none" ? f.primaryModuleId === null : f.primaryModuleId === moduleId || f.moduleIds.includes(moduleId))) &&
      (!stepId || (stepId === "none" ? f.auditStepId === null : f.auditStepId === stepId))
    ),
    [pool, q, status, moduleId, stepId]
  );
  const trashCount = features.filter((f) => f.deletedAt !== null).length;

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title={trash ? "Fonctionnalités — corbeille" : "Fonctionnalités"}
        subtitle={`${shown.length} fonctionnalité(s) affichée(s) sur ${pool.length}. Une idée mûre se transforme en une ou plusieurs fonctionnalités, que l'on spécifie ici.`}
        actions={
          <>
            <Button onClick={() => set("corbeille", trash ? "" : "1")} aria-pressed={trash}>
              <Trash2 size={15} aria-hidden="true" /> {trash ? "Retour" : `Corbeille (${trashCount})`}
            </Button>
            {!trash && <Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" /> Nouvelle fonctionnalité</Button>}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-[1_1_260px]">
          <Search size={16} aria-hidden="true" className="absolute top-3 left-3 text-muted" />
          <input type="search" aria-label="Rechercher une fonctionnalité" placeholder="Rechercher un titre ou une référence…" value={q} onChange={(e) => set("q", e.target.value)} className={`${fieldClass} h-10 w-full pl-9`} />
        </div>
        <select aria-label="Filtrer par statut" value={status} onChange={(e) => set("statut", e.target.value)} className={`${fieldClass} h-10`}>
          <option value="">Tous les statuts</option>
          {FEATURE_STATUSES.map((s) => <option key={s} value={s}>{FEATURE_STATUS_LABELS[s]}</option>)}
        </select>
        <select aria-label="Filtrer par module" value={moduleId} onChange={(e) => set("module", e.target.value)} className={`${fieldClass} h-10`}>
          <option value="">Tous les modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          <option value="none">Sans module</option>
        </select>
        {auditSteps.length > 0 && (
          <select aria-label="Filtrer par étape d'audit" value={stepId} onChange={(e) => set("etape", e.target.value)} className={`${fieldClass} h-10`}>
            <option value="">Toutes les étapes d'audit</option>
            {auditSteps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="none">Sans étape</option>
          </select>
        )}
      </div>

      {!ready && <p className="text-muted">Chargement…</p>}
      {ready && shown.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          {pool.length === 0 && !trash
            ? <>Aucune fonctionnalité pour l'instant. Ouvrez une idée au statut « Besoin validé » et cliquez sur <strong>Transformer en fonctionnalités</strong>.</>
            : "Aucune fonctionnalité ne correspond."}
        </div>
      )}

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {shown.map((f) => {
          const c = specCompleteness(f);
          const open = openPoints(f).length;
          const mod = moduleById(f.primaryModuleId);
          const origins = f.ideaIds.map((id) => ideas.find((i) => i.id === id)?.ref).filter(Boolean);
          return (
            <li key={f.id}>
              <Link to={`/fonctionnalites/${f.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-4 py-3 text-ink no-underline hover:border-accent">
                <span className="font-mono text-xs text-muted">{f.ref}</span>
                <span className="min-w-[200px] flex-1">
                  <span className="block font-semibold">{f.title}</span>
                  <span className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
                    <ModuleChip name={mod?.name ?? "Sans module"} color={mod?.color} />
                    {origins.length > 0 && <span>Issue de {origins.join(", ")}</span>}
                  </span>
                </span>
                <span className="flex w-36 items-center gap-2 text-xs text-muted" title={`Complétude : ${c.filled}/${c.total}`}>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><span className={clsx("block h-full rounded-full", c.percent === 100 ? "bg-emerald-500" : "bg-accent")} style={{ width: `${c.percent}%` }} /></span>
                  {c.percent} %
                </span>
                {open > 0 && <span className="flex items-center gap-1 text-xs font-semibold text-warn-ink"><AlertTriangle size={13} aria-hidden="true" />{open} à arbitrer</span>}
                <span className="flex items-center gap-1 text-[13px] text-muted" aria-label={`${f.commentCount} commentaire(s)`}><MessageCircle size={14} aria-hidden="true" />{f.commentCount}</span>
                <FeatureStatusBadge status={f.status} />
              </Link>
            </li>
          );
        })}
      </ul>
      {creating && <NewFeatureDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

function NewFeatureDialog({ onClose }: { onClose: () => void }) {
  const { uid } = useSession();
  const navigate = useNavigate();
  const { modules } = useAppData();
  const [title, setTitle] = useState("");
  const [moduleId, setModuleId] = useState("");
  const { busy, error, run } = useAction();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const out = { id: "" };
    if (await run(async () => { out.id = await createFeature({ uid }, title, { primaryModuleId: moduleId || null }); })) navigate(`/fonctionnalites/${out.id}`);
  };
  return (
    <Modal title="Nouvelle fonctionnalité" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <p className="m-0 text-[13px] text-muted">Le plus souvent, une fonctionnalité naît d'une idée (bouton « Transformer en fonctionnalités » sur la fiche de l'idée). Vous pouvez aussi en créer une directement.</p>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Intitulé
          <input autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Génération du rapport au format Word" className={`${fieldClass} h-11 text-[15px] font-normal`} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Module principal
          <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} className={`${fieldClass} h-11 font-normal`}>
            <option value="">À définir</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="flex justify-end gap-2.5">
          <Button type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy || !title.trim()}>Créer</Button>
        </div>
      </form>
    </Modal>
  );
}
