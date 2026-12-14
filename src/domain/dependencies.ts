/**
 * Dépendances entre fonctionnalités (V3, lot 8).
 * « A nécessite B » : B doit exister (au moins en test) avant de développer A. Ces liens ne doivent pas former de boucle.
 */
import type { Dependency, DependencyType, Feature } from "./schemas";
import { statusRank } from "./features";

export const DEPENDENCY_LABELS: Record<DependencyType, { label: string; verb: string }> = {
  requires: { label: "Nécessite", verb: "nécessite" },
  sharesData: { label: "Partage des données avec", verb: "partage des données avec" },
  impacts: { label: "Impacte", verb: "impacte" }
};

type Dep = Pick<Dependency, "fromFeatureId" | "toFeatureId" | "type" | "deletedAt">;
type Feat = Pick<Feature, "id" | "status" | "ref" | "title" | "deletedAt">;

const live = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);
const requires = (deps: Dep[]) => live(deps).filter((d) => d.type === "requires");

/** Vrai si ajouter « from nécessite to » créerait une boucle (ou une auto-dépendance). */
export function wouldCreateCycle(deps: Dep[], from: string, to: string): boolean {
  if (from === to) return true;
  const edges = requires(deps);
  const stack = [to];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop() as string;
    if (cur === from) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const e of edges) if (e.fromFeatureId === cur) stack.push(e.toFeatureId);
  }
  return false;
}

/** Vrai si le même lien existe déjà (même sens, même type). */
export function isDuplicate(deps: Dep[], from: string, to: string, type: DependencyType): boolean {
  return live(deps).some((d) => d.fromFeatureId === from && d.toFeatureId === to && d.type === type);
}

/** Fonctionnalités nécessaires à `featureId` qui ne sont pas encore au moins « En test ». */
export function blockersOf(featureId: string, deps: Dep[], features: Feat[]): Feat[] {
  const byId = new Map(live(features).map((f) => [f.id, f]));
  return requires(deps)
    .filter((d) => d.fromFeatureId === featureId)
    .map((d) => byId.get(d.toFeatureId))
    .filter((f): f is Feat => f !== undefined && statusRank(f.status) < statusRank("inTest"));
}

/**
 * Niveau de chaque fonctionnalité : 0 = ne nécessite rien ; n = 1 + niveau maximal de ce qu'elle nécessite.
 * Sert à l'ordre de développement conseillé et à la mise en page du graphe.
 */
export function dependencyLevels(features: Feat[], deps: Dep[]): Map<string, number> {
  const ids = new Set(live(features).map((f) => f.id));
  const edges = requires(deps).filter((d) => ids.has(d.fromFeatureId) && ids.has(d.toFeatureId));
  const levels = new Map<string, number>();
  const visiting = new Set<string>();
  const level = (id: string): number => {
    const known = levels.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0; // boucle (ne devrait pas exister) : on coupe
    visiting.add(id);
    const prereq = edges.filter((e) => e.fromFeatureId === id).map((e) => level(e.toFeatureId) + 1);
    visiting.delete(id);
    const v = Math.max(0, ...prereq);
    levels.set(id, v);
    return v;
  };
  for (const id of ids) level(id);
  return levels;
}

/** Ordre de développement conseillé : les prérequis d'abord, puis par référence. */
export function developmentOrder<T extends Feat>(features: T[], deps: Dep[]): T[] {
  const levels = dependencyLevels(features, deps);
  return live(features).sort((a, b) => (levels.get(a.id) ?? 0) - (levels.get(b.id) ?? 0) || a.ref.localeCompare(b.ref));
}
