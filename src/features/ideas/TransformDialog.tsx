import { Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { transformIdea } from "../../data/features";
import type { Idea } from "../../domain/schemas";
import { Button, ErrorText, Modal, fieldClass } from "../../ui/primitives";

/** Transformer une idée en une ou plusieurs fonctionnalités (nouvelles ou existantes). */
export function TransformDialog({ idea, onClose }: { idea: Idea; onClose: () => void }) {
  const { uid } = useSession();
  const { features } = useAppData();
  const [titles, setTitles] = useState<string[]>([idea.title]);
  const [linked, setLinked] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  const existing = features.filter((f) => f.deletedAt === null && !f.ideaIds.includes(idea.id));
  const count = titles.filter((t) => t.trim()).length + linked.length;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (count === 0) return;
    if (await run(() => transformIdea({ uid }, idea, titles, linked))) onClose();
  };

  return (
    <Modal title="Transformer en fonctionnalités" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <p className="m-0 text-[13px] text-muted">
          Découpez l'idée « {idea.title} » en fonctionnalités à spécifier. Elles reprennent son module et ses données ; le lien avec l'idée est conservé dans les deux sens.
        </p>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold">Nouvelles fonctionnalités</span>
          {titles.map((t, k) => (
            <div key={k} className="flex gap-1.5">
              <input
                aria-label={`Intitulé de la fonctionnalité ${k + 1}`}
                value={t}
                maxLength={200}
                autoFocus={k === titles.length - 1}
                onChange={(e) => setTitles(titles.map((x, j) => (j === k ? e.target.value : x)))}
                placeholder="Ex. : Reprise automatique des constats"
                className={`${fieldClass} h-10 min-w-0 flex-1`}
              />
              <button type="button" aria-label="Retirer cette ligne" onClick={() => setTitles(titles.filter((_, j) => j !== k))} className="rounded-lg px-2 text-muted hover:text-ink"><X size={15} aria-hidden="true" /></button>
            </div>
          ))}
          {titles.length < 20 && (
            <button type="button" onClick={() => setTitles([...titles, ""])} className="flex items-center gap-1.5 self-start text-[13px] font-semibold text-link">
              <Plus size={14} aria-hidden="true" /> Ajouter une fonctionnalité
            </button>
          )}
        </div>
        {existing.length > 0 && (
          <fieldset className="m-0 flex max-h-44 flex-col gap-1.5 overflow-auto border-0 p-0">
            <legend className="mb-1.5 text-[13px] font-semibold">Ou rattacher à des fonctionnalités existantes</legend>
            {existing.map((f) => (
              <label key={f.id} className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" checked={linked.includes(f.id)} onChange={(e) => setLinked(e.target.checked ? [...linked, f.id] : linked.filter((x) => x !== f.id))} className="h-4 w-4 accent-[var(--al-accent)]" />
                {f.ref} — {f.title}
              </label>
            ))}
          </fieldset>
        )}
        {error && <ErrorText>{error}</ErrorText>}
        <div className="flex justify-end gap-2.5">
          <Button type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy || count === 0}>{busy ? "Transformation…" : `Transformer (${count})`}</Button>
        </div>
      </form>
    </Modal>
  );
}
