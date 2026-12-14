import { Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAction } from "../../app/useAction";
import { detectEditConflict } from "../../domain/concurrency";
import { Button, ErrorText, fieldClass } from "../../ui/primitives";

/**
 * Texte modifiable sur place : « Modifier » → zone de saisie → « Enregistrer » / « Annuler ».
 * Une rubrique à la fois, pour ne pas écraser le travail d'un collègue.
 */
export function EditableText({
  label,
  value,
  onSave,
  multiline = true,
  maxLength,
  required = false,
  emptyHint,
  display
}: {
  label: string;
  value: string;
  onSave: (next: string) => Promise<void>;
  multiline?: boolean;
  maxLength: number;
  required?: boolean;
  emptyHint?: string;
  display?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [base, setBase] = useState(value); // valeur au début de la saisie
  const [conflict, setConflict] = useState(false);
  const { busy, error, setError, run } = useAction();

  const start = () => {
    setDraft(value);
    setBase(value);
    setConflict(false);
    setError(null);
    setEditing(true);
  };
  const close = () => {
    setConflict(false);
    setEditing(false);
  };
  const write = async () => {
    if (await run(() => onSave(draft.trim()))) close();
  };
  const save = async () => {
    if (required && !draft.trim()) return setError("Ce champ ne peut pas être vide.");
    // Un collègue a-t-il enregistré cette rubrique pendant la saisie ?
    const verdict = detectEditConflict(base, value, draft);
    if (verdict === "identical") return close();
    if (verdict === "conflict") return setConflict(true);
    if (draft.trim() === value.trim()) return close();
    await write();
  };

  if (editing) {
    const common = {
      "aria-label": label,
      autoFocus: true,
      value: draft,
      maxLength,
      onChange: (e: { target: { value: string } }) => setDraft(e.target.value)
    };
    return (
      <div className="flex flex-col gap-2">
        {multiline ? (
          <textarea {...common} rows={5} className={`${fieldClass} resize-y py-2.5`} />
        ) : (
          <input {...common} onKeyDown={(e) => e.key === "Enter" && void save()} className={`${fieldClass} h-11 text-lg font-semibold`} />
        )}
        {error && <ErrorText>{error}</ErrorText>}
        {conflict ? (
          <div role="alert" className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[13px] dark:border-amber-800 dark:bg-amber-950/40">
            <strong>Un collègue a modifié cette rubrique pendant votre saisie.</strong>
            <span className="text-muted">Sa version :</span>
            <p className="m-0 max-h-40 overflow-auto rounded-lg bg-surface p-2.5 whitespace-pre-line">{value || "(vide)"}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" className="h-9" onClick={() => void write()} disabled={busy}>Garder ma version</Button>
              <Button className="h-9" onClick={close} disabled={busy}>Reprendre sa version</Button>
              <Button variant="ghost" className="h-9" onClick={() => { setBase(value); setConflict(false); }}>Continuer à modifier</Button>
            </div>
            <span className="text-xs text-muted">Quel que soit votre choix, l'autre version reste consultable dans l'historique.</span>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button variant="primary" className="h-9" onClick={() => void save()} disabled={busy}>
              {busy ? "Enregistrement…" : "Enregistrer"}
            </Button>
            <Button className="h-9" onClick={close} disabled={busy}>Annuler</Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {value.trim() ? (
          display ?? <p className="m-0 whitespace-pre-line">{value}</p>
        ) : (
          <div className="rounded-[10px] border border-dashed border-line px-3.5 py-3 text-[13px] text-muted">
            {emptyHint ?? "À compléter — ce champ pourra être renseigné plus tard, par n'importe quel membre."}
          </div>
        )}
      </div>
      <button
        onClick={start}
        aria-label={`Modifier : ${label}`}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-link hover:bg-surface-2"
      >
        <Pencil size={14} aria-hidden="true" /> Modifier
      </button>
    </div>
  );
}
