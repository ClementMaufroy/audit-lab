import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import clsx from "clsx";
import { AlertTriangle, GripVertical } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { changeFeatureStatus } from "../../data/features";
import { blockersOf } from "../../domain/dependencies";
import { FEATURE_STATUS_LABELS, canChangeFeatureStatus, specCompleteness } from "../../domain/features";
import { FEATURE_STATUSES, type Feature, type FeatureStatus } from "../../domain/schemas";
import { coverageMatrix, trackingStats } from "../../domain/tracking";
import { FEATURE_STATUS_COLORS, FeatureStatusBadge, ModuleChip } from "../../ui/badges";
import { Card, ErrorText, PageHeader } from "../../ui/primitives";

export function TrackingPage() {
  const { uid } = useSession();
  const { ready, features, dependencies, modules, moduleById } = useAppData();
  const [notice, setNotice] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const live = features.filter((f) => f.deletedAt === null);
  const s = useMemo(() => trackingStats(features, dependencies, modules), [features, dependencies, modules]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor));
  const byId = new Map(live.map((f) => [f.id, f]));

  const move = async (f: Feature, to: FeatureStatus) => {
    const blockers = blockersOf(f.id, dependencies, features).map((b) => b.ref);
    const v = canChangeFeatureStatus(f, to, blockers);
    if (!v.ok) return setNotice({ tone: "error", text: `${f.ref} : ${v.reason}` });
    try {
      await changeFeatureStatus({ uid }, f, to, FEATURE_STATUS_LABELS[to]);
      setNotice({ tone: "info", text: `${f.ref} : « ${FEATURE_STATUS_LABELS[to]} » enregistré.` });
    } catch {
      setNotice({ tone: "error", text: "Le changement n'a pas abouti. Vérifiez votre connexion." });
    }
  };
  const onDragEnd = (e: DragEndEvent) => {
    const f = byId.get(String(e.active.id));
    const to = e.over?.id as FeatureStatus | undefined;
    if (f && to && to !== f.status) void move(f, to);
  };
  const title = (id: string | number) => byId.get(String(id))?.title ?? "la fonctionnalité";

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader title="Suivi du projet" subtitle="L'avancement des fonctionnalités, de la spécification à la livraison. Les idées ont leur propre cycle, sur le mur." />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <Kpi label="Fonctionnalités" value={s.total} />
        <Kpi label="Spécifiées" value={s.specified} />
        <Kpi label="Prêtes à développer" value={s.ready} />
        <Kpi label="En cours (dév. + test)" value={s.inProgress} />
        <Kpi label="Terminées" value={s.done} hint={`${s.progress} % du total`} />
        <Kpi label="Complétude moyenne" value={`${s.avgCompleteness} %`} />
        <Kpi label="Points à arbitrer" value={s.openPoints} warn={s.openPoints > 0} />
        <Kpi label="Bloquées" value={s.blocked} warn={s.blocked > 0} hint="attendent un prérequis" />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-3.5">
        <Card>
          <h2 className="mt-0 mb-3 text-[15px] font-semibold">Répartition par statut</h2>
          <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            {s.byStatus.filter((x) => x.count).map((x) => <div key={x.status} style={{ flex: `${x.count} 1 0`, background: FEATURE_STATUS_COLORS[x.status] }} />)}
          </div>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0">
            {s.byStatus.map((x) => (
              <li key={x.status} className="flex items-center gap-1.5 text-[13px]">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: FEATURE_STATUS_COLORS[x.status] }} />
                <span className="text-muted">{FEATURE_STATUS_LABELS[x.status]}</span><span className="font-semibold">{x.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mt-0 mb-3 text-[15px] font-semibold">Avancement par module</h2>
          {s.byModule.length === 0 && <p className="m-0 text-[13px] text-muted">Aucune fonctionnalité.</p>}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {s.byModule.map((x) => {
              const m = moduleById(x.moduleId);
              const pct = x.total ? Math.round((x.done / x.total) * 100) : 0;
              return (
                <li key={x.moduleId ?? "none"} className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)_70px] items-center gap-2.5 text-[13px]">
                  <ModuleChip name={m?.name ?? "Sans module"} color={m?.color} />
                  <span className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true"><span className="block h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></span>
                  <span className="text-right text-muted">{x.done} / {x.total}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <CoverageCard />

      {notice && (notice.tone === "error" ? <ErrorText>{notice.text}</ErrorText> : <p role="status" className="m-0 text-sm text-muted">{notice.text}</p>)}
      {!ready && <p className="text-muted">Chargement…</p>}

      <DndContext
        sensors={sensors}
        onDragEnd={onDragEnd}
        accessibility={{
          screenReaderInstructions: { draggable: "Espace pour saisir, flèches pour déplacer, Espace pour déposer, Échap pour annuler." },
          announcements: {
            onDragStart: ({ active }) => `« ${title(active.id)} » saisie.`,
            onDragOver: ({ active, over }) => (over ? `« ${title(active.id)} » au-dessus de ${FEATURE_STATUS_LABELS[over.id as FeatureStatus]}.` : "Hors des colonnes."),
            onDragEnd: ({ active, over }) => (over ? `« ${title(active.id)} » déposée dans ${FEATURE_STATUS_LABELS[over.id as FeatureStatus]}.` : "Déplacement annulé."),
            onDragCancel: () => "Déplacement annulé."
          }
        }}
      >
        <p className="mb-0 text-[13px] text-muted">Glissez une carte par sa poignée pour changer son statut. Les règles s'appliquent (spécification validée, prérequis prêts, « Terminée » après « En test »).</p>
        <div className="flex items-start gap-3 overflow-x-auto pb-2.5">
          {FEATURE_STATUSES.map((st) => <Column key={st} status={st} features={live.filter((f) => f.status === st)} />)}
        </div>
      </DndContext>
    </div>
  );
}

function Kpi({ label, value, hint, warn = false }: { label: string; value: number | string; hint?: string; warn?: boolean }) {
  return (
    <Card className="px-4 py-3.5">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={clsx("mt-0.5 text-[28px] font-bold tracking-tight", warn && "text-warn-ink")}>{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </Card>
  );
}

function Column({ status, features }: { status: FeatureStatus; features: Feature[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section ref={setNodeRef} aria-label={FEATURE_STATUS_LABELS[status]}
      className={clsx("flex w-[250px] shrink-0 flex-col gap-2 rounded-2xl p-2.5 transition-colors", isOver ? "bg-accent-soft outline-2 outline-accent outline-dashed" : "bg-surface-2")}>
      <div className="flex items-center gap-2 px-1 pt-1"><FeatureStatusBadge status={status} /><span className="text-[13px] font-semibold text-muted">{features.length}</span></div>
      {features.map((f) => <TrackCard key={f.id} feature={f} />)}
      {features.length === 0 && <div className="rounded-xl border border-dashed border-line px-2.5 py-4 text-center text-xs text-muted">—</div>}
    </section>
  );
}

function TrackCard({ feature: f }: { feature: Feature }) {
  const { moduleById, dependencies, features } = useAppData();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: f.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const m = moduleById(f.primaryModuleId);
  const c = specCompleteness(f);
  const blocked = f.status !== "done" && blockersOf(f.id, dependencies, features).length > 0;
  return (
    <div ref={setNodeRef} style={style} className={clsx("flex gap-1.5 rounded-xl border border-line bg-surface p-2.5", isDragging && "relative z-10 shadow-xl")}>
      <button {...listeners} {...attributes} aria-label={`Déplacer ${f.ref}`} className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-ink">
        <GripVertical size={16} aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <ModuleChip name={m?.name ?? "Sans module"} color={m?.color} />
        <Link to={`/fonctionnalites/${f.id}`} className="leading-snug font-semibold text-ink no-underline hover:underline">{f.title}</Link>
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="font-mono">{f.ref}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" title={`Complétude ${c.percent} %`}><span className="block h-full rounded-full bg-accent" style={{ width: `${c.percent}%` }} /></span>
          {blocked && <AlertTriangle size={13} aria-label="Bloquée par un prérequis" className="text-warn-ink" />}
        </span>
      </div>
    </div>
  );
}

/** Couverture du processus d'audit : fonctionnalités par module et par étape d'audit. */
function CoverageCard() {
  const { features, modules, auditSteps, moduleById } = useAppData();
  const c = useMemo(() => coverageMatrix(features, modules, auditSteps), [features, modules, auditSteps]);
  const stepName = (id: string | null) => (id === null ? "Sans étape" : auditSteps.find((x) => x.id === id)?.name ?? "");
  const link = (moduleId: string | null, stepId: string | null) =>
    `/fonctionnalites?module=${moduleId ?? "none"}&etape=${stepId ?? "none"}`;
  return (
    <Card>
      <h2 className="mt-0 mb-1 text-[15px] font-semibold">Couverture du processus d'audit</h2>
      <p className="mt-0 mb-3 text-[13px] text-muted">
        Nombre de fonctionnalités par module et par étape d'audit. Une colonne vide signale une étape que le futur logiciel ne couvre pas encore.
        Cliquez sur un nombre pour voir les fonctionnalités concernées.
      </p>
      {auditSteps.length === 0 ? (
        <p className="m-0 text-[13px] text-muted">Aucune étape d'audit : ajoutez-les dans Paramètres.</p>
      ) : (
        <>
          {c.uncoveredSteps.length > 0 && (
            <p role="status" className="mt-0 mb-3 flex items-center gap-1.5 text-[13px] font-medium text-warn-ink">
              <AlertTriangle size={14} aria-hidden="true" />
              Étape(s) sans fonctionnalité : {c.uncoveredSteps.map(stepName).join(", ")}.
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <caption className="sr-only">Fonctionnalités par module (lignes) et par étape d'audit (colonnes)</caption>
              <thead>
                <tr>
                  <th scope="col" className="p-2 text-left font-semibold text-muted">Module</th>
                  {c.steps.map((st) => (
                    <th key={st ?? "none"} scope="col" className={clsx("p-2 text-center font-semibold", st !== null && c.uncoveredSteps.includes(st) ? "text-warn-ink" : "text-muted")}>{stepName(st)}</th>
                  ))}
                  <th scope="col" className="p-2 text-center font-semibold text-muted">Total</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r) => {
                  const m = moduleById(r.moduleId);
                  return (
                    <tr key={r.moduleId ?? "none"} className="border-t border-line">
                      <th scope="row" className="p-2 text-left font-normal"><ModuleChip name={m?.name ?? "Sans module"} color={m?.color} /></th>
                      {r.cells.map((n, k) => (
                        <td key={k} className="p-2 text-center">
                          {n > 0
                            ? <Link to={link(r.moduleId, c.steps[k] ?? null)} className="inline-block min-w-7 rounded-md bg-surface-2 px-2 py-0.5 font-semibold text-ink no-underline hover:underline">{n}</Link>
                            : <span className="text-muted" aria-label="aucune">·</span>}
                        </td>
                      ))}
                      <td className="p-2 text-center font-semibold">{r.total}</td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-line">
                  <th scope="row" className="p-2 text-left font-semibold">Total</th>
                  {c.stepTotals.map((n, k) => <td key={k} className="p-2 text-center font-semibold">{n}</td>)}
                  <td className="p-2 text-center font-semibold">{c.stepTotals.reduce((a, b) => a + b, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
