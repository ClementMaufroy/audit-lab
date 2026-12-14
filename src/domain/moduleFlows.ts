/**
 * Flux entre modules — décision D15.
 * Les dépendances entre modules ne sont JAMAIS saisies : elles se déduisent des objets métier.
 * Le module X dépend du module Y si X lit un objet métier dont Y est la source unique.
 */
import type { BusinessObject } from "./schemas";

type ObjectLink = Pick<BusinessObject, "id" | "sourceModuleId" | "userModuleIds" | "deletedAt">;

export interface ModuleFlow {
  fromModuleId: string; // source
  toModuleId: string; // lecteur
  objectIds: string[];
}

const alive = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);

export function computeFlows(objects: ObjectLink[]): ModuleFlow[] {
  const byKey = new Map<string, ModuleFlow>();
  for (const o of alive(objects)) {
    for (const user of o.userModuleIds) {
      if (user === o.sourceModuleId) continue;
      const key = `${o.sourceModuleId}>${user}`;
      const flow = byKey.get(key) ?? { fromModuleId: o.sourceModuleId, toModuleId: user, objectIds: [] };
      flow.objectIds.push(o.id);
      byKey.set(key, flow);
    }
  }
  return [...byKey.values()];
}

/** Modules dont `moduleId` lit des données (ses fournisseurs). */
export function suppliersOf(moduleId: string, objects: ObjectLink[]): string[] {
  return unique(computeFlows(objects).filter((f) => f.toModuleId === moduleId).map((f) => f.fromModuleId));
}

/** Modules qui lisent des données dont `moduleId` est la source. */
export function consumersOf(moduleId: string, objects: ObjectLink[]): string[] {
  return unique(computeFlows(objects).filter((f) => f.fromModuleId === moduleId).map((f) => f.toModuleId));
}

/**
 * Normalise un objet métier : la source n'est jamais parmi ses lecteurs, pas de doublon.
 * À appliquer avant toute écriture.
 */
export function normalizeObjectLinks<T extends Pick<BusinessObject, "sourceModuleId" | "userModuleIds">>(o: T): T {
  return { ...o, userModuleIds: unique(o.userModuleIds.filter((u) => u !== o.sourceModuleId)) };
}

/**
 * Alerte de cohérence sur une idée : son module lit un objet sans être déclaré lecteur.
 * Retourne les identifiants d'objets concernés.
 */
export function undeclaredReads(
  idea: { moduleId: string | null; objectIds: string[] },
  objects: ObjectLink[]
): string[] {
  if (!idea.moduleId) return [];
  const moduleId = idea.moduleId;
  return alive(objects)
    .filter((o) => idea.objectIds.includes(o.id))
    .filter((o) => o.sourceModuleId !== moduleId && !o.userModuleIds.includes(moduleId))
    .map((o) => o.id);
}

function unique<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}
