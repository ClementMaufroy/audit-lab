import { ChevronDown, ChevronUp, Lock, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import {
  applyModuleMerge, applyTagMerge, createItem, deleteItem, loadSeedStructure, setObjectReader, updateItem, writeOrders
} from "../../data/structure";
import {
  canDeleteAuditStep, canDeleteBand, canDeleteModule, canDeleteObject, planModuleMerge, tagCounts
} from "../../domain/integrity";
import { IDEA_STATUSES, PRIORITIES, type Module } from "../../domain/schemas";
import { moduleShort, moveInOrder, nextColor, nextOrder, MODULE_PALETTE } from "../../domain/structure";
import { IDEA_SECTIONS } from "../../domain/ideas";
import { PRIORITY_LABELS } from "../../domain/workflows";
import { StatusBadge } from "../../ui/badges";
import { Button, Card, ErrorText, IconButton, InlineInput, PageHeader, fieldClass } from "../../ui/primitives";

export function SettingsPage() {
  const { ready, modules, bands } = useAppData();
  const empty = ready && modules.length === 0 && bands.length === 0;
  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title="Paramètres"
        subtitle="Ce que vous pouvez adapter vous-mêmes. Chaque changement s'applique immédiatement partout, sans perte d'information."
      />
      {empty && <SeedCard />}
      <ModulesSection />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(360px,1fr))] items-start gap-4">
        <BandsSection />
        <AuditStepsSection />
      </div>
      <ObjectsSection />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(360px,1fr))] items-start gap-4">
        <TagsSection />
        <FixedCard />
      </div>
    </div>
  );
}

function Section({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="m-0 text-base font-semibold">{title}</h2>
        <p className="mt-0.5 mb-0 text-[13px] text-muted">{intro}</p>
      </div>
      {children}
    </Card>
  );
}

function useActor() {
  const { uid } = useSession();
  return { uid };
}

// ---------------------------------------------------------------- Proposition de départ

function SeedCard() {
  const actor = useActor();
  const { busy, error, run } = useAction();
  return (
    <Card className="flex flex-wrap items-center gap-4 border-accent bg-accent-soft">
      <Sparkles size={22} aria-hidden="true" className="text-link" />
      <div className="min-w-[240px] flex-1">
        <div className="font-semibold">La structure du futur logiciel est vide</div>
        <div className="text-[13px] text-muted">
          Chargez la proposition de départ de la maquette : 3 étapes, 9 modules, 11 étapes d'audit, 10 objets métier. Tout reste modifiable.
        </div>
      </div>
      <Button variant="primary" disabled={busy} onClick={() => void run(() => loadSeedStructure(actor))}>
        {busy ? "Chargement…" : "Charger la proposition de départ"}
      </Button>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

// ---------------------------------------------------------------- Modules

function ModulesSection() {
  const actor = useActor();
  const { modules, bands, ideas } = useAppData();
  const [name, setName] = useState("");
  const { busy, error, run } = useAction();

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const data = {
      name: n, short: moduleShort(n), color: MODULE_PALETTE[modules.length % MODULE_PALETTE.length], description: "", objectives: [],
      bandId: bands[bands.length - 1]?.id ?? null, order: nextOrder(modules)
    };
    if (await run(() => createItem(actor, "modules", data, n))) setName("");
  };

  return (
    <Section title="Modules du futur logiciel" intro="Renommez, recolorez, rangez dans une étape, réordonnez. Fusionner rattache tout au module choisi : idées, données, objectifs.">
      {modules.map((m) => <ModuleRow key={m.id} module={m} count={ideas.filter((i) => i.deletedAt === null && i.moduleId === m.id).length} />)}
      {modules.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun module.</p>}
      <form onSubmit={add} className="flex flex-wrap gap-2 pt-1">
        <input aria-label="Nom du nouveau module" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Nom d'un nouveau module…" className={`${fieldClass} h-10 flex-[1_1_260px] border-dashed`} />
        <Button type="submit" variant="primary" className="h-10" disabled={busy || !name.trim()}>Ajouter le module</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </Section>
  );
}

function ModuleRow({ module: m, count }: { module: Module; count: number }) {
  const actor = useActor();
  const { modules, bands, ideas, objects, screens, features } = useAppData();
  const [mergeInto, setMergeInto] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { busy, error, setError, run } = useAction();
  const target = modules.find((x) => x.id === mergeInto);
  const world = { ideas, modules, objects, screens, features };

  const save = (patch: Partial<Module>) => void run(() => updateItem(actor, "modules", m, patch));
  const move = (dir: -1 | 1) => {
    const orders = moveInOrder(modules, m.id, dir);
    if (orders) void run(() => writeOrders(actor, "modules", orders));
  };
  const merge = () => {
    if (!target) return;
    const r = planModuleMerge(m.id, target.id, world, modules);
    if (!r.ok) return setError(r.reason);
    void run(() => applyModuleMerge(actor, m, target, r.plan)).then(() => setMergeInto(""));
  };
  const askDelete = () => {
    const v = canDeleteModule(m.id, world);
    if (!v.ok) return setError(v.reason);
    setConfirmDelete(true);
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface-2 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label={`Changer la couleur de ${m.name}`}
          title="Changer la couleur"
          onClick={() => save({ color: nextColor(m.color) })}
          className="h-9 w-9 shrink-0 rounded-[10px] border-2 border-surface"
          style={{ background: m.color }}
        />
        <InlineInput label="Nom du module" value={m.name} maxLength={80} onCommit={(v) => save({ name: v })} className="min-w-0 flex-[1_1_200px] font-medium" />
        <InlineInput label="Abréviation" value={m.short} maxLength={3} onCommit={(v) => save({ short: v.toUpperCase() })} className="w-16 text-center font-semibold" />
        <select aria-label="Étape de la cartographie" value={m.bandId ?? ""} onChange={(e) => save({ bandId: e.target.value || null })} className={`${fieldClass} h-9 w-[180px] max-w-full min-w-0 shrink-0`}>
          <option value="">Sans étape</option>
          {bands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <span className="w-[70px] text-center text-xs text-muted">{count} idée(s)</span>
        <IconButton label="Monter" onClick={() => move(-1)} disabled={busy}><ChevronUp size={15} aria-hidden="true" /></IconButton>
        <IconButton label="Descendre" onClick={() => move(1)} disabled={busy}><ChevronDown size={15} aria-hidden="true" /></IconButton>
        <select aria-label={`Fusionner ${m.name} dans un autre module`} value={mergeInto} onChange={(e) => setMergeInto(e.target.value)} className={`${fieldClass} h-9 w-[170px] max-w-full min-w-0 shrink-0`}>
          <option value="">Fusionner dans…</option>
          {modules.filter((x) => x.id !== m.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <IconButton label={`Supprimer ${m.name}`} onClick={askDelete}><Trash2 size={14} aria-hidden="true" /></IconButton>
      </div>
      {target && (
        <div className="flex flex-wrap items-center gap-2 px-1 text-[13px]">
          <span>Fusionner « {m.name} » dans « {target.name} » ? Ses {count} idée(s), ses données et ses objectifs y seront rattachés, puis « {m.name} » disparaîtra.</span>
          <Button variant="primary" className="h-8 px-3" onClick={merge} disabled={busy}>Fusionner</Button>
          <Button variant="ghost" className="h-8 px-3" onClick={() => setMergeInto("")}>Annuler</Button>
        </div>
      )}
      {confirmDelete && (
        <div className="flex flex-wrap items-center gap-2 px-1 text-[13px]">
          <span>Supprimer définitivement le module « {m.name} » ?</span>
          <Button className="h-8 px-3" onClick={() => void run(() => deleteItem("modules", m.id))} disabled={busy}>Supprimer</Button>
          <Button variant="ghost" className="h-8 px-3" onClick={() => setConfirmDelete(false)}>Annuler</Button>
        </div>
      )}
      {error && <div className="px-1"><ErrorText>{error}</ErrorText></div>}
    </div>
  );
}

// ---------------------------------------------------------------- Étapes de la cartographie

function BandsSection() {
  const actor = useActor();
  const { bands, modules, ideas, objects, screens, features } = useAppData();
  const { busy, error, setError, run } = useAction();
  const world = { ideas, modules, objects, screens, features };

  return (
    <Section title="Étapes de la cartographie" intro="Les grandes colonnes de la cartographie. Une étape ne peut être supprimée que vide.">
      {bands.map((b, k) => (
        <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 p-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-[13px] font-bold">{k + 1}</span>
          <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1">
            <InlineInput label="Nom de l'étape" value={b.name} maxLength={80} onCommit={(v) => void run(() => updateItem(actor, "mapBands", b, { name: v }))} className="font-semibold" />
            <InlineInput label="Sous-titre de l'étape" value={b.subtitle} maxLength={160} placeholder="Sous-titre" onCommit={(v) => void run(() => updateItem(actor, "mapBands", b, { subtitle: v }))} className="h-8 text-[13px] text-muted" />
          </div>
          <span className="text-xs text-muted">{modules.filter((m) => m.bandId === b.id).length} module(s)</span>
          <IconButton label="Déplacer avant" disabled={busy} onClick={() => { const o = moveInOrder(bands, b.id, -1); if (o) void run(() => writeOrders(actor, "mapBands", o)); }}><ChevronUp size={15} aria-hidden="true" /></IconButton>
          <IconButton label="Déplacer après" disabled={busy} onClick={() => { const o = moveInOrder(bands, b.id, 1); if (o) void run(() => writeOrders(actor, "mapBands", o)); }}><ChevronDown size={15} aria-hidden="true" /></IconButton>
          <IconButton
            label={`Supprimer l'étape ${b.name}`}
            onClick={() => {
              const v = canDeleteBand(b.id, world);
              if (!v.ok) return setError(v.reason);
              void run(() => deleteItem("mapBands", b.id));
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <Button className="h-9 self-start border-dashed" disabled={busy} onClick={() => void run(() => createItem(actor, "mapBands", { name: "Nouvelle étape", subtitle: "", order: nextOrder(bands) }, "Nouvelle étape"))}>
        + Ajouter une étape
      </Button>
      {error && <ErrorText>{error}</ErrorText>}
    </Section>
  );
}

// ---------------------------------------------------------------- Étapes d'audit

function AuditStepsSection() {
  const actor = useActor();
  const { auditSteps, ideas, modules, objects, screens, features } = useAppData();
  const [name, setName] = useState("");
  const { busy, error, setError, run } = useAction();
  const world = { ideas, modules, objects, screens, features };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(() => createItem(actor, "auditSteps", { name: name.trim(), order: nextOrder(auditSteps) }, name.trim()))) setName("");
  };

  return (
    <Section title="Étapes du processus d'audit" intro="Votre découpage du cycle d'audit, dans l'ordre, pour classer les idées et les fonctionnalités. Renommer met à jour toutes les fiches ; les flèches changent l'ordre.">
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {auditSteps.map((s, k) => {
          const nIdeas = ideas.filter((i) => i.deletedAt === null && i.auditStepId === s.id).length;
          const nFeatures = features.filter((f) => f.deletedAt === null && f.auditStepId === s.id).length;
          const move = (dir: -1 | 1) => {
            const o = moveInOrder(auditSteps, s.id, dir);
            if (o) void run(() => writeOrders(actor, "auditSteps", o));
          };
          return (
            <li key={s.id} className="flex items-center gap-1.5 rounded-[10px] bg-surface-2 p-1.5">
              <span className="w-6 shrink-0 text-center text-xs font-semibold text-muted" aria-hidden="true">{k + 1}</span>
              <InlineInput label="Nom de l'étape d'audit" value={s.name} maxLength={80} onCommit={(v) => void run(() => updateItem(actor, "auditSteps", s, { name: v }))} className="h-8 min-w-0 flex-1 text-[13px]" />
              <span className="shrink-0 px-1 text-xs text-muted">{nIdeas} idée(s) · {nFeatures} fonct.</span>
              <IconButton label={`Monter l'étape ${s.name}`} disabled={busy || k === 0} onClick={() => move(-1)}><ChevronUp size={15} aria-hidden="true" /></IconButton>
              <IconButton label={`Descendre l'étape ${s.name}`} disabled={busy || k === auditSteps.length - 1} onClick={() => move(1)}><ChevronDown size={15} aria-hidden="true" /></IconButton>
              <IconButton
                label={`Supprimer l'étape ${s.name}`}
                onClick={() => {
                  const v = canDeleteAuditStep(s.id, world);
                  if (!v.ok) return setError(v.reason);
                  void run(() => deleteItem("auditSteps", s.id));
                }}
              >
                <Trash2 size={13} aria-hidden="true" />
              </IconButton>
            </li>
          );
        })}
      </ol>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input aria-label="Nouvelle étape d'audit" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Ajouter une étape (ex. : Contradictoire)…" className={`${fieldClass} h-9 flex-[1_1_220px] border-dashed`} />
        <Button type="submit" variant="primary" className="h-9" disabled={busy || !name.trim()}>Ajouter</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </Section>
  );
}

// ---------------------------------------------------------------- Objets métier

function ObjectsSection() {
  const actor = useActor();
  const { objects, modules, ideas, screens, features } = useAppData();
  const [name, setName] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const { busy, error, setError, run } = useAction();

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const first = modules[0];
    if (!name.trim() || !first) return;
    if (await run(() => createItem(actor, "businessObjects", { name: name.trim(), description: "", sourceModuleId: first.id, userModuleIds: [] }, name.trim()))) setName("");
  };

  return (
    <Section
      title="Objets métier (données du futur logiciel)"
      intro="Chaque donnée a une seule source : le module où elle est créée et modifiée. Les autres modules la lisent seulement. Les liens de la cartographie en découlent."
    >
      {objects.map((o) => {
        const n = ideas.filter((i) => i.deletedAt === null && i.objectIds.includes(o.id)).length;
        const source = modules.find((m) => m.id === o.sourceModuleId);
        return (
          <div key={o.id} className="flex flex-col gap-2 rounded-xl bg-surface-2 p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <InlineInput label="Nom de la donnée" value={o.name} maxLength={80} onCommit={(v) => void run(() => updateItem(actor, "businessObjects", o, { name: v }))} className="min-w-0 flex-[1_1_180px] font-semibold" />
              <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                Source unique
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: source?.color ?? "#A1A1AA" }} />
                <select
                  value={o.sourceModuleId}
                  onChange={(e) => void run(() => updateItem(actor, "businessObjects", o, { sourceModuleId: e.target.value }))}
                  className={`${fieldClass} h-9 w-[200px] max-w-full min-w-0 text-[13px] font-medium text-ink`}
                >
                  {!source && <option value={o.sourceModuleId}>Module supprimé</option>}
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <span className="text-xs text-muted">{n} idée(s)</span>
              <IconButton
                label={`Supprimer la donnée ${o.name}`}
                onClick={() => {
                  const v = canDeleteObject(o.id, ideas, screens, features);
                  if (!v.ok) return setError(v.reason);
                  setError(null);
                  setConfirmId(o.id);
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
              </IconButton>
            </div>
            {confirmId === o.id && (
              <div className="flex flex-wrap items-center gap-2 px-1 text-[13px]">
                <span>Supprimer définitivement la donnée « {o.name} » ?</span>
                <Button className="h-8 px-3" disabled={busy} onClick={() => void run(() => deleteItem("businessObjects", o.id)).then((done) => done && setConfirmId(null))}>Supprimer</Button>
                <Button variant="ghost" className="h-8 px-3" onClick={() => setConfirmId(null)}>Annuler</Button>
              </div>
            )}
            <InlineInput label={`Description de ${o.name}`} value={o.description} maxLength={1000} placeholder="Description…" onCommit={(v) => void run(() => updateItem(actor, "businessObjects", o, { description: v }))} className="h-8 text-[13px] text-muted" />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-muted">Lue par :</span>
              {modules.filter((m) => m.id !== o.sourceModuleId).map((m) => {
                const on = o.userModuleIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    aria-pressed={on}
                    onClick={() => void run(() => setObjectReader(actor, o, m.id, !on))}
                    className="h-7 rounded-full px-2.5 text-xs font-semibold"
                    style={on ? { background: m.color, color: "#fff", border: `1px solid ${m.color}` } : { border: "1px dashed var(--al-line)", color: "var(--al-muted)" }}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {objects.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun objet métier.</p>}
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input aria-label="Nom de la nouvelle donnée" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Nouvelle donnée (ex. : Pièce justificative)…" className={`${fieldClass} h-10 flex-[1_1_260px] border-dashed`} />
        <Button type="submit" variant="primary" className="h-10" disabled={busy || !name.trim() || modules.length === 0}>Ajouter la donnée</Button>
      </form>
      {modules.length === 0 && <p className="m-0 text-xs text-muted">Créez d'abord un module : toute donnée a une source.</p>}
      {error && <ErrorText>{error}</ErrorText>}
    </Section>
  );
}

// ---------------------------------------------------------------- Mots-clés

function TagsSection() {
  const actor = useActor();
  const { ideas } = useAppData();
  const tags = useMemo(() => tagCounts(ideas), [ideas]);
  const { busy, error, run } = useAction();
  return (
    <Section title="Mots-clés" intro="Créés librement depuis les fiches. Ici, vous fusionnez les doublons (« Word » et « word », par exemple).">
      {tags.map((t) => (
        <div key={t.tag} className="flex items-center gap-2.5 rounded-[10px] bg-surface-2 py-1.5 pr-1.5 pl-3">
          <span className="font-medium">#{t.tag}</span>
          <span className="text-xs text-muted">{t.count} idée(s)</span>
          <select
            aria-label={`Fusionner le mot-clé ${t.tag}`}
            value=""
            disabled={busy}
            onChange={(e) => e.target.value && void run(() => applyTagMerge(actor, ideas, t.tag, e.target.value))}
            className={`${fieldClass} ml-auto h-8 text-[13px]`}
          >
            <option value="">Fusionner dans…</option>
            {tags.filter((x) => x.tag !== t.tag).map((x) => <option key={x.tag} value={x.tag}>#{x.tag}</option>)}
          </select>
        </div>
      ))}
      {tags.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun mot-clé pour l'instant.</p>}
      {error && <ErrorText>{error}</ErrorText>}
    </Section>
  );
}

// ---------------------------------------------------------------- Fixe par conception

function FixedCard() {
  return (
    <Card className="flex flex-col gap-3 border-dashed bg-surface-2">
      <div className="flex items-center gap-2">
        <Lock size={16} aria-hidden="true" />
        <h2 className="m-0 text-base font-semibold">Fixe par conception</h2>
      </div>
      <p className="m-0 text-[13px] text-muted">
        Ces éléments portent des règles (tableau de bord, Kanban, suivi, export pour Claude). Ils évoluent par une petite évolution validée ensemble, pas par un réglage.
      </p>
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted">Cycle de vie d'une idée</div>
        <div className="flex flex-wrap gap-1.5">{IDEA_STATUSES.map((s) => <StatusBadge key={s} status={s} />)}</div>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted">Priorité (MoSCoW)</div>
        <div className="text-[13px]">{PRIORITIES.map((p) => PRIORITY_LABELS[p]).join(" · ")}</div>
      </div>
      <div>
        <div className="mb-1 text-xs font-semibold text-muted">Rubriques d'une fiche d'idée</div>
        <div className="text-[13px]">{IDEA_SECTIONS.map((s) => s.label).join(" · ")}</div>
      </div>
    </Card>
  );
}
