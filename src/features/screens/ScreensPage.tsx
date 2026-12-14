import clsx from "clsx";
import { ChevronDown, ChevronUp, Plus, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { createItem, deleteItem, loadSeedScreens, updateItem, writeOrders } from "../../data/structure";
import { canDeleteScreen, canDeleteTemplate } from "../../domain/integrity";
import { canSetParent, flattenTree, pathOf } from "../../domain/screenTree";
import { TEMPLATE_KINDS, type Screen, type Template, type TemplateKind } from "../../domain/schemas";
import { moveInOrder, nextOrder } from "../../domain/structure";
import { TEMPLATE_KIND_LABELS } from "../../domain/workflows";
import { Button, Card, ErrorText, IconButton, InlineInput, PageHeader, fieldClass } from "../../ui/primitives";
import { TemplatePreview } from "./TemplatePreview";

export function ScreensPage() {
  const { uid } = useSession();
  const actor = { uid };
  const { ready, screens, templates, modules, objects, moduleById } = useAppData();
  const [params, setParams] = useSearchParams();
  const { busy, error, run } = useAction();
  const tree = useMemo(() => flattenTree(screens), [screens]);
  const selected = screens.find((s) => s.id === params.get("ecran")) ?? tree[0]?.screen;
  const select = (id: string) => setParams({ ecran: id }, { replace: true });
  const usedTemplates = templates.filter((t) => screens.some((s) => s.templateId === t.id)).length;

  const addScreen = async (parentId: string | null) => {
    const siblings = screens.filter((s) => s.parentId === parentId);
    const out = { id: "" };
    const ok = await run(async () => {
      out.id = await createItem(actor, "screens", {
        name: "Nouvel écran", parentId, templateId: templates.find((t) => t.kind === "sheet")?.id ?? templates[0]?.id ?? null,
        moduleId: null, objectIds: [], note: "", order: nextOrder(siblings)
      }, "Nouvel écran");
    });
    if (ok && out.id) select(out.id);
  };

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title="Écrans et navigation"
        subtitle={
          screens.length
            ? `Le plan des écrans du futur logiciel : ${screens.length} écran(s) construits sur ${usedTemplates} gabarit(s). Chaque mise en page est conçue une fois, puis réutilisée.`
            : "Le plan des écrans du futur logiciel, bâti sur quelques gabarits communs."
        }
        actions={<Button onClick={() => void addScreen(null)} disabled={busy}><Plus size={15} aria-hidden="true" /> Écran de premier niveau</Button>}
      />

      {ready && templates.length === 0 && (
        <Card className="flex flex-wrap items-center gap-4 border-accent bg-accent-soft">
          <Sparkles size={22} aria-hidden="true" className="text-link" />
          <div className="min-w-[240px] flex-1">
            <div className="font-semibold">Aucun gabarit pour l'instant</div>
            <div className="text-[13px] text-muted">
              Chargez les 6 gabarits et l'exemple de navigation de la maquette (Connexion › Missions › Mission et ses onglets…).
              {modules.length === 0 && " Chargez d'abord la structure dans Paramètres pour que les écrans soient reliés aux modules."}
            </div>
          </div>
          <Button variant="primary" disabled={busy} onClick={() => void run(() => loadSeedScreens(actor, modules, objects))}>
            {busy ? "Chargement…" : "Charger l'exemple de navigation"}
          </Button>
        </Card>
      )}
      {error && <ErrorText>{error}</ErrorText>}

      <div className="flex flex-wrap items-start gap-4">
        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-0.5 p-3.5">
          <h2 className="mt-0 mb-2 ml-1.5 text-[15px] font-semibold">Arborescence</h2>
          {tree.map(({ screen: s, depth }) => {
            const tpl = templates.find((t) => t.id === s.templateId);
            const mod = moduleById(s.moduleId);
            const on = selected?.id === s.id;
            return (
              <button
                key={s.id}
                aria-current={on ? "true" : undefined}
                onClick={() => select(s.id)}
                className={clsx("flex min-h-10 items-center gap-2 rounded-[9px] pr-2.5 text-left", on ? "bg-accent-soft font-semibold" : "font-medium hover:bg-surface-2")}
                style={{ paddingLeft: 10 + depth * 22 }}
              >
                {depth > 0 && <span aria-hidden="true" className="text-muted">└</span>}
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full border border-line" style={{ background: mod?.color ?? "transparent" }} />
                <span className="flex-1">{s.name}</span>
                <span className="rounded-md bg-surface-2 px-2 py-px text-[11px] font-semibold whitespace-nowrap text-muted">{tpl?.name ?? "Sans gabarit"}</span>
              </button>
            );
          })}
          {tree.length === 0 && <p className="m-1.5 text-[13px] text-muted">Aucun écran.</p>}
        </Card>

        <div className="min-w-0 flex-[999_1_520px]">
          {selected ? <ScreenSheet key={selected.id} screen={selected} onAddChild={() => void addScreen(selected.id)} onSelect={select} /> : (
            <Card><p className="m-0 text-muted">Sélectionnez ou créez un écran.</p></Card>
          )}
        </div>
      </div>

      <TemplatesSection />
    </div>
  );
}

function ScreenSheet({ screen: s, onAddChild, onSelect }: { screen: Screen; onAddChild: () => void; onSelect: (id: string) => void }) {
  const { uid } = useSession();
  const actor = { uid };
  const { screens, templates, modules, objects, ideas, features } = useAppData();
  const { busy, error, setError, run } = useAction();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tpl = templates.find((t) => t.id === s.templateId);
  const children = screens.filter((x) => x.parentId === s.id).sort((a, b) => a.order - b.order);
  const siblings = screens.filter((x) => x.parentId === s.parentId);
  const reuse = tpl ? screens.filter((x) => x.templateId === tpl.id).length : 0;
  const save = (patch: Partial<Screen>) => void run(() => updateItem(actor, "screens", s, patch));
  const label = "flex flex-col gap-1 text-xs font-semibold text-muted";
  const select = `${fieldClass} h-10 text-[14px] font-normal text-ink`;

  const changeParent = (parentId: string | null) => {
    if (!canSetParent(screens, s.id, parentId)) return setError("Un écran ne peut pas être placé sous lui-même ni sous l'un de ses sous-écrans.");
    save({ parentId, order: nextOrder(screens.filter((x) => x.parentId === parentId)) });
  };
  const move = (dir: -1 | 1) => {
    const orders = moveInOrder(siblings, s.id, dir);
    if (orders) void run(() => writeOrders(actor, "screens", orders));
  };
  const askDelete = () => {
    const v = canDeleteScreen(s.id, { ideas, modules, objects, screens, features });
    if (!v.ok) return setError(v.reason);
    setConfirmDelete(true);
  };

  return (
    <Card className="flex flex-col gap-3.5">
      <div className="text-xs text-muted">{pathOf(screens, s.id).join("  ›  ")}</div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        <label className={label}>
          Nom de l'écran
          <InlineInput label="Nom de l'écran" value={s.name} maxLength={80} onCommit={(v) => save({ name: v })} className="h-10 text-[14px] font-semibold text-ink" />
        </label>
        <label className={label}>
          Gabarit
          <select className={select} value={s.templateId ?? ""} onChange={(e) => save({ templateId: e.target.value || null })}>
            <option value="">Sans gabarit</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className={label}>
          Écran parent
          <select className={select} value={s.parentId ?? ""} onChange={(e) => changeParent(e.target.value || null)}>
            <option value="">Aucun (premier niveau)</option>
            {screens.filter((x) => canSetParent(screens, s.id, x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className={label}>
          Module
          <select className={select} value={s.moduleId ?? ""} onChange={(e) => save({ moduleId: e.target.value || null })}>
            <option value="">Transverse</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
          <div className="text-xs font-semibold text-muted">
            Aperçu du gabarit{tpl ? ` · réutilisé par ${reuse} écran(s)` : ""}
          </div>
          <TemplatePreview kind={tpl?.kind ?? null} tabs={children.map((c) => c.name)} />
          <div className="text-xs text-muted">{tpl?.description || (tpl ? "" : "Choisissez un gabarit.")}</div>
        </div>
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3">
          <div>
            <div className="mb-1.5 text-xs font-semibold text-muted">Données affichées (objets métier)</div>
            <div className="flex flex-wrap gap-1.5">
              {objects.map((o) => {
                const on = s.objectIds.includes(o.id);
                return (
                  <button
                    key={o.id}
                    aria-pressed={on}
                    onClick={() => save({ objectIds: on ? s.objectIds.filter((x) => x !== o.id) : [...s.objectIds, o.id] })}
                    className={clsx("h-7 rounded-full px-2.5 text-xs font-semibold", on ? "border border-accent bg-accent text-accent-ink" : "border border-dashed border-line text-muted")}
                  >
                    {o.name}
                  </button>
                );
              })}
              {objects.length === 0 && <Link to="/parametres" className="text-xs font-semibold text-link">Définir les objets métier</Link>}
            </div>
          </div>
          <NoteEditor screen={s} />
          <div className="text-[13px]">
            <span className="text-muted">Sous-écrans : </span>
            {children.length ? children.map((c, k) => (
              <span key={c.id}>{k > 0 && ", "}<button onClick={() => onSelect(c.id)} className="font-medium text-link">{c.name}</button></span>
            )) : "aucun"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Button variant="primary" className="h-10" onClick={onAddChild} disabled={busy}><Plus size={15} aria-hidden="true" /> Ajouter un sous-écran</Button>
        <IconButton label="Monter parmi ses voisins" onClick={() => move(-1)} disabled={busy}><ChevronUp size={15} aria-hidden="true" /></IconButton>
        <IconButton label="Descendre parmi ses voisins" onClick={() => move(1)} disabled={busy}><ChevronDown size={15} aria-hidden="true" /></IconButton>
        {confirmDelete ? (
          <>
            <span className="text-[13px]">Supprimer l'écran « {s.name} » ?</span>
            <Button className="h-9" onClick={() => void run(() => deleteItem("screens", s.id))} disabled={busy}>Supprimer</Button>
            <Button variant="ghost" className="h-9" onClick={() => setConfirmDelete(false)}>Annuler</Button>
          </>
        ) : (
          <Button variant="ghost" className="h-10" onClick={askDelete}><Trash2 size={14} aria-hidden="true" /> Supprimer l'écran</Button>
        )}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

function NoteEditor({ screen: s }: { screen: Screen }) {
  const { uid } = useSession();
  const [draft, setDraft] = useState(s.note);
  const { busy, error, run } = useAction();
  const dirty = draft.trim() !== s.note;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`note-${s.id}`} className="text-xs font-semibold text-muted">Organisation et comportement de cet écran</label>
      <textarea
        id={`note-${s.id}`}
        rows={4}
        maxLength={3000}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Ex. : groupé par année du plan, puis par statut ; année en cours dépliée."
        className={`${fieldClass} resize-y py-2.5`}
      />
      {dirty && (
        <div className="flex gap-2">
          <Button variant="primary" className="h-9" disabled={busy} onClick={() => void run(() => updateItem({ uid }, "screens", s, { note: draft.trim() }))}>Enregistrer la note</Button>
          <Button className="h-9" onClick={() => setDraft(s.note)}>Annuler</Button>
        </div>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

function TemplatesSection() {
  const { uid } = useSession();
  const actor = { uid };
  const { templates, screens, ideas, modules, objects } = useAppData();
  const [name, setName] = useState("");
  const { busy, error, setError, run } = useAction();

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(() => createItem(actor, "templates", { name: name.trim(), kind: "sheet", description: "" }, name.trim()))) setName("");
  };
  const remove = (t: Template) => {
    const v = canDeleteTemplate(t.id, { ideas, modules, objects, screens });
    if (!v.ok) return setError(v.reason);
    void run(() => deleteItem("templates", t.id));
  };

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="m-0 text-base font-semibold">Gabarits (squelettes communs)</h2>
        <p className="mt-0.5 mb-0 text-[13px] text-muted">Modifier un gabarit le modifie pour tous les écrans qui l'utilisent. Un gabarit utilisé ne peut pas être supprimé.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-2.5">
        {templates.map((t) => {
          const users = screens.filter((s) => s.templateId === t.id);
          return (
            <div key={t.id} className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3">
              <div className="flex items-center gap-1.5">
                <InlineInput label="Nom du gabarit" value={t.name} maxLength={80} onCommit={(v) => void run(() => updateItem(actor, "templates", t, { name: v }))} className="min-w-0 flex-1 font-semibold" />
                <IconButton label={`Supprimer le gabarit ${t.name}`} onClick={() => remove(t)}><Trash2 size={13} aria-hidden="true" /></IconButton>
              </div>
              <select
                aria-label={`Type de mise en page de ${t.name}`}
                value={t.kind}
                onChange={(e) => void run(() => updateItem(actor, "templates", t, { kind: e.target.value as TemplateKind }))}
                className={`${fieldClass} h-8 text-[13px]`}
              >
                {TEMPLATE_KINDS.map((k) => <option key={k} value={k}>{TEMPLATE_KIND_LABELS[k]}</option>)}
              </select>
              <InlineInput label={`Description de ${t.name}`} value={t.description} maxLength={500} placeholder="Description…" onCommit={(v) => void run(() => updateItem(actor, "templates", t, { description: v }))} className="h-8 text-[13px] text-muted" />
              <div className="text-xs">
                <span className="font-bold">{users.length} écran(s)</span>{" "}
                <span className="text-muted">· {users.length ? users.map((u) => u.name).join(", ") : "aucun écran pour l'instant"}</span>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input aria-label="Nom du nouveau gabarit" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Nouveau gabarit (ex. : Calendrier)…" className={`${fieldClass} h-10 flex-[1_1_260px] border-dashed`} />
        <Button type="submit" variant="primary" className="h-10" disabled={busy || !name.trim()}>Ajouter le gabarit</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}
