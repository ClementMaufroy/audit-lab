import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { changeContextList, saveProjectContext } from "../../data/features";
import { Button, Card, ErrorText, fieldClass } from "../../ui/primitives";
import { EditableText } from "../common/EditableText";

/** Contexte du projet : repris en tête de chaque export complet pour Claude. */
export function ProjectContextCard() {
  const { uid } = useSession();
  const { context } = useAppData();
  return (
    <Card className="flex flex-col gap-3.5">
      <div>
        <h2 className="m-0 text-base font-semibold">Contexte du projet</h2>
        <p className="mt-0.5 mb-0 text-[13px] text-muted">Repris en tête de chaque export complet : il évite à Claude de deviner ce que vous avez déjà décidé.</p>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-semibold tracking-wider text-muted uppercase">Vision</div>
        <EditableText label="Vision du futur logiciel" value={context?.vision ?? ""} maxLength={10000}
          emptyHint="À compléter — à quoi doit servir le futur logiciel, pour qui, ce qui fera son succès."
          onSave={(vision) => saveProjectContext({ uid }, context, { vision })} />
      </div>
      <ContextList field="constraints" title="Contraintes d'architecture connues" placeholder="Ex. : application web, sans installation sur les postes" />
      <ContextList field="decisions" title="Décisions déjà prises" placeholder="Ex. : le rapport est produit au format Word" />
    </Card>
  );
}

function ContextList({ field, title, placeholder }: { field: "constraints" | "decisions"; title: string; placeholder: string }) {
  const { uid } = useSession();
  const { context } = useAppData();
  const [draft, setDraft] = useState("");
  const { busy, error, run } = useAction();
  const items = context?.[field] ?? [];
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const v = draft.trim();
    if (!v) return;
    const ok = await run(() => (context ? changeContextList({ uid }, field, v, true) : saveProjectContext({ uid }, null, { [field]: [v] })));
    if (ok) setDraft("");
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-xs font-semibold tracking-wider text-muted uppercase">{title}</div>
      {items.map((x) => (
        <div key={x} className="flex items-start gap-2 text-[14px]">
          <span className="text-muted" aria-hidden="true">•</span>
          <span className="flex-1">{x}</span>
          <button aria-label={`Retirer : ${x}`} onClick={() => void run(() => changeContextList({ uid }, field, x, false))} className="rounded p-1 text-muted hover:text-ink"><X size={12} aria-hidden="true" /></button>
        </div>
      ))}
      <form onSubmit={add} className="flex gap-1.5">
        <input aria-label={`Ajouter : ${title}`} value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} className={`${fieldClass} h-9 min-w-0 flex-1 text-[13px]`} />
        <Button type="submit" className="h-9 px-3" disabled={busy || !draft.trim()}>Ajouter</Button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
