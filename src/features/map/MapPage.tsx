import clsx from "clsx";
import { ArrowRight, Pencil, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { updateItem } from "../../data/structure";
import { computeFlows, consumersOf, suppliersOf } from "../../domain/moduleFlows";
import type { Module } from "../../domain/schemas";
import { isMature } from "../../domain/workflows";
import { StatusBadge } from "../../ui/badges";
import { Button, Card, ErrorText, PageHeader, fieldClass } from "../../ui/primitives";

export function MapPage() {
  const { ready, bands, modules, objects, ideas, moduleById } = useAppData();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get("module");
  const selected = moduleById(selectedId);
  const live = ideas.filter((i) => i.deletedAt === null);
  const suppliers = selected ? suppliersOf(selected.id, objects) : [];
  const consumers = selected ? consumersOf(selected.id, objects) : [];

  const stats = (m: Module) => {
    const mine = live.filter((i) => i.moduleId === m.id);
    const considered = mine.filter((i) => i.status !== "rejected");
    return {
      count: mine.length,
      maturity: considered.length ? Math.round((considered.filter((i) => isMature(i.status)).length / considered.length) * 100) : 0
    };
  };

  const columns = [
    ...bands.map((b) => ({ id: b.id, title: b.name, subtitle: b.subtitle, modules: modules.filter((m) => m.bandId === b.id) })),
    ...(modules.some((m) => !m.bandId || !bands.some((b) => b.id === m.bandId))
      ? [{ id: "none", title: "Sans étape", subtitle: "À ranger dans Paramètres", modules: modules.filter((m) => !m.bandId || !bands.some((b) => b.id === m.bandId)) }]
      : [])
  ];
  const flows = useMemo(
    () =>
      computeFlows(objects)
        .filter((f) => moduleById(f.fromModuleId) && moduleById(f.toModuleId))
        .sort((a, b) => modules.findIndex((m) => m.id === a.fromModuleId) - modules.findIndex((m) => m.id === b.fromModuleId)),
    [objects, modules, moduleById]
  );

  if (ready && modules.length === 0) {
    return (
      <div className="al-fade flex flex-col gap-4">
        <PageHeader title="Cartographie fonctionnelle" />
        <Card className="text-center">
          <p className="mt-0">La structure du futur logiciel n'est pas encore définie.</p>
          <Link to="/parametres" className="font-semibold text-link">Aller dans Paramètres pour charger la proposition de départ</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title="Cartographie fonctionnelle"
        subtitle="La structure envisagée du futur logiciel, dans l'ordre du cycle d'audit. Sélectionnez un module pour ouvrir sa fiche."
        actions={<Link to="/parametres" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold text-ink no-underline"><Pencil size={15} aria-hidden="true" /> Modifier la structure</Link>}
      />

      <div className="flex flex-wrap items-start gap-4">
        <div className="grid min-w-0 flex-[999_1_600px] grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
          {columns.map((c, k) => (
            <section key={c.id} aria-label={c.title} className="flex flex-col gap-2.5 rounded-[18px] bg-surface-2 p-3.5">
              <div className="flex items-center gap-2.5 px-1 pb-1">
                <span className="flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-line bg-surface text-[13px] font-bold">{k + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{c.title}</div>
                  {c.subtitle && <div className="text-xs text-muted">{c.subtitle}</div>}
                </div>
                {k < columns.length - 1 && <ArrowRight size={18} aria-hidden="true" className="text-muted" />}
              </div>
              {c.modules.map((m) => {
                const s = stats(m);
                const isSel = selected?.id === m.id;
                const related = suppliers.includes(m.id) ? "Lui fournit des données" : consumers.includes(m.id) ? "Utilise ses données" : null;
                const deps = suppliersOf(m.id, objects).map((id) => moduleById(id)?.name).filter(Boolean);
                return (
                  <button
                    key={m.id}
                    aria-pressed={isSel}
                    onClick={() => setParams(isSel ? {} : { module: m.id }, { replace: true })}
                    className={clsx(
                      "flex flex-col gap-2.5 rounded-[14px] bg-surface p-3.5 text-left text-ink transition hover:-translate-y-0.5 hover:shadow-md",
                      isSel ? "border-2" : related ? "border-2 border-dashed border-accent" : "border border-line"
                    )}
                    style={isSel ? { borderColor: m.color } : undefined}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] text-xs font-bold text-white" style={{ background: m.color }}>{m.short}</span>
                      <span className="leading-tight font-semibold">{m.name}</span>
                    </span>
                    <span className="flex items-center gap-2.5 text-xs text-muted">
                      <span>{s.count} idée(s)</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full" style={{ width: `${s.maturity}%`, background: m.color }} /></span>
                      <span>{s.maturity} %</span>
                    </span>
                    <span className="text-xs text-muted">Reçoit des données de : {deps.length ? deps.join(", ") : "aucun module"}</span>
                    {related && <span className="w-fit rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-link">{related}</span>}
                  </button>
                );
              })}
              {c.modules.length === 0 && <div className="rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted">Aucun module</div>}
            </section>
          ))}
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5">
          {selected ? <ModulePanel key={selected.id} module={selected} onClose={() => setParams({}, { replace: true })} /> : (
            <Card><p className="m-0 text-muted">Sélectionnez un module pour afficher sa fiche.</p></Card>
          )}
        </aside>
      </div>

      <Card className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2.5">
          <div>
            <h2 className="m-0 text-base font-semibold">Flux de données entre modules</h2>
            <p className="mt-0.5 mb-0 text-[13px] text-muted">Calculés à partir des objets métier : chaque donnée part de sa source unique vers les modules qui la lisent.</p>
          </div>
          <Link to="/parametres" className="text-[13px] font-semibold text-link">Gérer les objets métier</Link>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(380px,1fr))] gap-1.5">
          {flows.map((f) => {
            const from = moduleById(f.fromModuleId);
            const to = moduleById(f.toModuleId);
            const hl = selected && (f.fromModuleId === selected.id || f.toModuleId === selected.id);
            return (
              <div key={`${f.fromModuleId}>${f.toModuleId}`} className={clsx("flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-[13px]", hl && "bg-accent-soft")}>
                <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap"><Dot color={from?.color} />{from?.name}</span>
                <ArrowRight size={15} aria-hidden="true" className="shrink-0 text-muted" />
                <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap"><Dot color={to?.color} />{to?.name}</span>
                <span className="ml-auto text-right text-muted">{f.objectIds.map((id) => objects.find((o) => o.id === id)?.name).join(", ")}</span>
              </div>
            );
          })}
          {flows.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun flux : aucun module ne lit encore les données d'un autre.</p>}
        </div>
      </Card>
    </div>
  );
}

function Dot({ color }: { color: string | undefined }) {
  return <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: color ?? "#A1A1AA" }} />;
}

function ModulePanel({ module: m, onClose }: { module: Module; onClose: () => void }) {
  const { uid } = useSession();
  const { ideas, objects, moduleById } = useAppData();
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState(m.description);
  const [objective, setObjective] = useState("");
  const { busy, error, run } = useAction();
  const actor = { uid };
  const produced = objects.filter((o) => o.sourceModuleId === m.id);
  const read = objects.filter((o) => o.sourceModuleId !== m.id && o.userModuleIds.includes(m.id));
  const related = ideas.filter((i) => i.deletedAt === null && i.moduleId === m.id);
  const names = (ids: string[]) => ids.map((id) => moduleById(id)?.name).filter(Boolean).join(", ") || "aucun module";

  const addObjective = async (e: FormEvent) => {
    e.preventDefault();
    if (!objective.trim()) return;
    if (await run(() => updateItem(actor, "modules", m, { objectives: [...m.objectives, objective.trim()] }))) setObjective("");
  };

  const label = "mb-1.5 text-xs font-semibold tracking-wider text-muted uppercase";
  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-white" style={{ background: m.color }}>{m.short}</span>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">Fiche module</div>
          <h2 className="m-0 text-lg font-bold">{m.name}</h2>
        </div>
        <button aria-label="Fermer la fiche" onClick={onClose} className="rounded-lg p-1.5 text-muted hover:text-ink"><X size={16} aria-hidden="true" /></button>
      </div>

      {editingDesc ? (
        <div className="flex flex-col gap-2">
          <textarea aria-label="Description du module" autoFocus rows={4} maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} className={`${fieldClass} resize-y py-2`} />
          <div className="flex gap-2">
            <Button variant="primary" className="h-9" disabled={busy} onClick={() => void run(() => updateItem(actor, "modules", m, { description: desc.trim() })).then((ok) => ok && setEditingDesc(false))}>Enregistrer</Button>
            <Button className="h-9" onClick={() => setEditingDesc(false)}>Annuler</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2">
          <p className="m-0 flex-1 whitespace-pre-line">{m.description || <span className="text-muted">Description à compléter.</span>}</p>
          <button onClick={() => { setDesc(m.description); setEditingDesc(true); }} className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-link" aria-label="Modifier la description du module">
            <Pencil size={13} aria-hidden="true" /> Modifier
          </button>
        </div>
      )}

      <div>
        <div className={label}>Objectifs</div>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {m.objectives.map((o, k) => (
            <li key={`${o}-${k}`} className="flex items-start gap-2 text-[13px]">
              <span className="font-bold" style={{ color: m.color }} aria-hidden="true">›</span>
              <span className="flex-1">{o}</span>
              <button aria-label={`Retirer l'objectif ${o}`} onClick={() => void run(() => updateItem(actor, "modules", m, { objectives: m.objectives.filter((_, j) => j !== k) }))} className="text-muted hover:text-ink">
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addObjective} className="mt-2 flex gap-1.5">
          <input aria-label="Nouvel objectif" value={objective} maxLength={300} onChange={(e) => setObjective(e.target.value)} placeholder="Ajouter un objectif…" className={`${fieldClass} h-9 min-w-0 flex-1 text-[13px]`} />
          <Button type="submit" className="h-9 px-3" disabled={busy || !objective.trim()}>Ajouter</Button>
        </form>
      </div>

      <div>
        <div className={label}>Données dont il est la source unique</div>
        <div className="flex flex-wrap gap-1.5">
          {produced.map((o) => <span key={o.id} className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: m.color }}>{o.name}</span>)}
          {produced.length === 0 && <span className="text-[13px] text-muted">Aucune</span>}
        </div>
      </div>
      <div>
        <div className={label}>Données qu'il lit</div>
        {read.map((o) => <div key={o.id} className="text-[13px]"><span className="font-semibold">{o.name}</span> <span className="text-muted">← {moduleById(o.sourceModuleId)?.name}</span></div>)}
        {read.length === 0 && <span className="text-[13px] text-muted">Aucune</span>}
      </div>
      <div className="text-[13px]">
        <div><span className="text-muted">Dépend donc de :</span> {names(suppliersOf(m.id, objects))}</div>
        <div><span className="text-muted">Alimente :</span> {names(consumersOf(m.id, objects))}</div>
      </div>

      <div>
        <div className={label}>Idées rattachées ({related.length})</div>
        <div className="flex flex-col gap-1.5">
          {related.map((i) => (
            <Link key={i.id} to={`/idees/${i.id}`} className="flex items-center justify-between gap-2 rounded-[10px] border border-line px-2.5 py-2 text-[13px] text-ink no-underline hover:border-accent">
              <span className="font-medium">{i.title}</span>
              <StatusBadge status={i.status} />
            </Link>
          ))}
          {related.length === 0 && <span className="text-[13px] text-muted">Aucune idée rattachée pour l'instant.</span>}
        </div>
      </div>
      <Link to="/parametres" className="text-[13px] font-semibold text-link">Renommer, déplacer ou fusionner ce module</Link>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}
