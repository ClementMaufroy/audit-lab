import { AlertTriangle, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { updateIdea } from "../../data/ideas";
import { updateItem } from "../../data/structure";
import { undeclaredReads } from "../../domain/moduleFlows";
import type { Idea } from "../../domain/schemas";
import { Card, ErrorText, fieldClass } from "../../ui/primitives";

/** Données (objets métier) concernées par l'idée, avec l'alerte de lecture non déclarée (D15). */
export function ConcernedData({ idea }: { idea: Idea }) {
  const { uid } = useSession();
  const { objects, objectById, moduleById } = useAppData();
  const { error, run } = useAction();
  const actor = { uid };
  const mod = moduleById(idea.moduleId);
  const warnings = new Set(undeclaredReads(idea, objects));
  const listed = idea.objectIds.map((id) => objectById(id)).filter((o) => o !== undefined);
  const available = objects.filter((o) => !idea.objectIds.includes(o.id));

  return (
    <Card className="flex flex-col gap-2.5">
      <h2 className="m-0 text-[15px] font-semibold">Données concernées</h2>
      {listed.map((o) => {
        const source = moduleById(o.sourceModuleId);
        const isSource = idea.moduleId !== null && o.sourceModuleId === idea.moduleId;
        return (
          <div key={o.id} className="flex flex-col gap-1.5 rounded-xl bg-surface-2 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: source?.color ?? "#A1A1AA" }} />
              <span className="flex-1 font-semibold">{o.name}</span>
              <button
                aria-label={`Retirer la donnée ${o.name}`}
                onClick={() => void run(() => updateIdea(actor, idea, { objectIds: idea.objectIds.filter((x) => x !== o.id) }))}
                className="rounded p-1 text-muted hover:text-ink"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
            <span className="text-xs text-muted">{isSource ? "Source unique : ce module" : `Lue depuis « ${source?.name ?? "?"} »`}</span>
            {warnings.has(o.id) && mod && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs dark:border-amber-800 dark:bg-amber-950/40">
                <span className="flex items-start gap-1.5">
                  <AlertTriangle size={13} aria-hidden="true" className="mt-px shrink-0 text-warn-ink" />
                  Le module « {mod.name} » n'est pas encore déclaré comme lecteur de cette donnée.
                </span>
                <button
                  onClick={() => void run(() => updateItem(actor, "businessObjects", o, { userModuleIds: [...o.userModuleIds, mod.id] }))}
                  className="self-start font-semibold text-link"
                >
                  Déclarer ce lien
                </button>
              </div>
            )}
          </div>
        );
      })}
      {listed.length === 0 && <span className="text-[13px] text-muted">Aucune donnée indiquée.</span>}
      {objects.length > 0 ? (
        <select
          aria-label="Ajouter une donnée concernée"
          value=""
          onChange={(e) => e.target.value && void run(() => updateIdea(actor, idea, { objectIds: [...idea.objectIds, e.target.value] }))}
          className={`${fieldClass} h-9 border-dashed text-[13px]`}
        >
          <option value="">+ Ajouter une donnée…</option>
          {available.map((o) => (
            <option key={o.id} value={o.id}>{o.name} (source : {moduleById(o.sourceModuleId)?.name ?? "?"})</option>
          ))}
        </select>
      ) : (
        <span className="text-xs text-muted">
          Les objets métier se définissent dans <Link to="/parametres" className="font-semibold text-link">Paramètres</Link>.
        </span>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}
