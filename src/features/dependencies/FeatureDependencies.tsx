import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { createDependency, deleteDependency } from "../../data/features";
import { DEPENDENCY_LABELS, isDuplicate, wouldCreateCycle } from "../../domain/dependencies";
import { DEPENDENCY_TYPES, type DependencyType, type Feature } from "../../domain/schemas";
import { FeatureStatusBadge } from "../../ui/badges";
import { Button, Card, ErrorText, fieldClass } from "../../ui/primitives";

/** Dépendances d'une fonctionnalité, dans les deux sens (V3). */
export function FeatureDependencies({ feature: f }: { feature: Feature }) {
  const { uid } = useSession();
  const { features, dependencies, featureById } = useAppData();
  const [type, setType] = useState<DependencyType>("requires");
  const [target, setTarget] = useState("");
  const { busy, error, setError, run } = useAction();
  const outgoing = dependencies.filter((d) => d.fromFeatureId === f.id);
  const incoming = dependencies.filter((d) => d.toFeatureId === f.id);
  const candidates = features.filter((x) => x.deletedAt === null && x.id !== f.id);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!target) return;
    if (isDuplicate(dependencies, f.id, target, type)) return setError("Ce lien existe déjà.");
    if (type === "requires" && wouldCreateCycle(dependencies, f.id, target)) {
      return setError("Impossible : cela créerait une boucle (l'autre fonctionnalité nécessite déjà celle-ci, directement ou non).");
    }
    if (await run(() => createDependency({ uid }, f.id, target, type, ""))) setTarget("");
  };

  const row = (otherId: string, depId: string, text: string) => {
    const other = featureById(otherId);
    return (
      <div key={depId} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-[13px]">
        <span className="min-w-0 flex-1">
          <span className="text-muted">{text} </span>
          {other ? <Link to={`/fonctionnalites/${other.id}`} className="font-medium text-link">{other.ref} — {other.title}</Link> : <span className="text-muted">fonctionnalité supprimée</span>}
        </span>
        {other && <FeatureStatusBadge status={other.status} />}
        <button aria-label="Supprimer ce lien" onClick={() => void run(() => deleteDependency(depId))} className="rounded p-1 text-muted hover:text-ink"><X size={12} aria-hidden="true" /></button>
      </div>
    );
  };

  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-[15px] font-semibold">Dépendances</h2>
        <Link to="/dependances" className="text-xs font-semibold text-link">Voir le graphe</Link>
      </div>
      {outgoing.map((d) => row(d.toFeatureId, d.id, DEPENDENCY_LABELS[d.type].label))}
      {incoming.map((d) => row(d.fromFeatureId, d.id, d.type === "requires" ? "Nécessaire à" : d.type === "sharesData" ? "Partage des données avec" : "Impactée par"))}
      {outgoing.length + incoming.length === 0 && <span className="text-[13px] text-muted">Aucune dépendance.</span>}
      {candidates.length > 0 && (
        <form onSubmit={add} className="flex flex-col gap-1.5 border-t border-line pt-2.5">
          <div className="flex gap-1.5">
            <select aria-label="Type de lien" value={type} onChange={(e) => setType(e.target.value as DependencyType)} className={`${fieldClass} h-9 text-[13px]`}>
              {DEPENDENCY_TYPES.map((t) => <option key={t} value={t}>{DEPENDENCY_LABELS[t].label}</option>)}
            </select>
            <select aria-label="Fonctionnalité liée" value={target} onChange={(e) => { setTarget(e.target.value); setError(null); }} className={`${fieldClass} h-9 min-w-0 flex-1 text-[13px]`}>
              <option value="">Choisir…</option>
              {candidates.map((x) => <option key={x.id} value={x.id}>{x.ref} — {x.title}</option>)}
            </select>
          </div>
          <Button type="submit" className="h-9 self-start" disabled={busy || !target}>Ajouter le lien</Button>
        </form>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}
