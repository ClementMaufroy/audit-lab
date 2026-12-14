/**
 * Règles d'intégrité (dossier de conception §5.3).
 * Fonctions pures : elles disent si une opération est permise et calculent ses effets.
 * La couche data/ applique ensuite le résultat en UNE transaction.
 */
import type { BusinessObject, Feature, Idea, Module, Screen } from "./schemas";
import { normalizeObjectLinks } from "./moduleFlows";

export type Verdict = { ok: true } | { ok: false; reason: string };
const ok: Verdict = { ok: true };
const no = (reason: string): Verdict => ({ ok: false, reason });
const alive = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);

interface World {
  ideas: Pick<Idea, "id" | "moduleId" | "auditStepId" | "deletedAt">[];
  modules: Pick<Module, "id" | "bandId" | "deletedAt">[];
  objects: Pick<BusinessObject, "id" | "sourceModuleId" | "userModuleIds" | "deletedAt">[];
  screens: Pick<Screen, "id" | "parentId" | "templateId" | "moduleId" | "objectIds" | "deletedAt">[];
  features?: (Pick<Feature, "id" | "primaryModuleId" | "moduleIds" | "screenId" | "objectIds" | "deletedAt"> & { auditStepId?: string | null })[];
}

export function canDeleteModule(moduleId: string, w: World): Verdict {
  const n = alive(w.ideas).filter((i) => i.moduleId === moduleId).length;
  if (n > 0) return no(`Ce module porte ${n} idée(s) : fusionnez-le plutôt dans un autre.`);
  if (alive(w.objects).some((o) => o.sourceModuleId === moduleId))
    return no("Ce module est la source unique d'une donnée : changez d'abord cette source.");
  const s = alive(w.screens).filter((x) => x.moduleId === moduleId).length;
  if (s > 0) return no(`Ce module est affiché par ${s} écran(s) : fusionnez-le plutôt dans un autre.`);
  const f = alive(w.features ?? []).filter((x) => x.primaryModuleId === moduleId || x.moduleIds.includes(moduleId)).length;
  if (f > 0) return no(`Ce module porte ${f} fonctionnalité(s) : fusionnez-le plutôt dans un autre.`);
  return ok;
}

export function canDeleteBand(bandId: string, w: World): Verdict {
  const n = alive(w.modules).filter((m) => m.bandId === bandId).length;
  return n > 0 ? no(`Cette étape contient ${n} module(s) : déplacez-les d'abord.`) : ok;
}

export function canDeleteAuditStep(stepId: string, w: World): Verdict {
  const n = alive(w.ideas).filter((i) => i.auditStepId === stepId).length;
  if (n > 0) return no(`Étape utilisée par ${n} idée(s) : renommez-la plutôt.`);
  const f = alive(w.features ?? []).filter((x) => x.auditStepId === stepId).length;
  return f > 0 ? no(`Étape utilisée par ${f} fonctionnalité(s) : renommez-la plutôt.`) : ok;
}

export function canDeleteObject(
  objectId: string,
  ideas: Pick<Idea, "objectIds" | "deletedAt">[],
  screens: Pick<Screen, "objectIds" | "deletedAt">[] = [],
  features: Pick<Feature, "objectIds" | "deletedAt">[] = []
): Verdict {
  const n = alive(ideas).filter((i) => i.objectIds.includes(objectId)).length;
  if (n > 0) return no(`Donnée citée par ${n} idée(s) : renommez-la plutôt.`);
  const s = alive(screens).filter((x) => x.objectIds.includes(objectId)).length;
  if (s > 0) return no(`Donnée affichée par ${s} écran(s) : retirez-la d'abord de ces écrans.`);
  const f = alive(features).filter((x) => x.objectIds.includes(objectId)).length;
  return f > 0 ? no(`Donnée nécessaire à ${f} fonctionnalité(s) : renommez-la plutôt.`) : ok;
}

export function canDeleteTemplate(templateId: string, w: World): Verdict {
  const n = alive(w.screens).filter((s) => s.templateId === templateId).length;
  return n > 0 ? no(`Gabarit utilisé par ${n} écran(s).`) : ok;
}

export function canDeleteScreen(screenId: string, w: World): Verdict {
  const n = alive(w.screens).filter((s) => s.parentId === screenId).length;
  if (n > 0) return no(`Cet écran a ${n} sous-écran(s) : déplacez-les d'abord.`);
  const f = alive(w.features ?? []).filter((x) => x.screenId === screenId).length;
  return f > 0 ? no(`${f} fonctionnalité(s) sont rattachées à cet écran : rattachez-les ailleurs d'abord.`) : ok;
}

export interface ModuleMergePlan {
  ideaUpdates: { id: string; moduleId: string }[];
  screenUpdates: { id: string; moduleId: string }[];
  objectUpdates: { id: string; sourceModuleId: string; userModuleIds: string[] }[];
  featureUpdates: { id: string; primaryModuleId: string | null; moduleIds: string[] }[];
  intoObjectives: string[];
}

/** Calcule tous les effets d'une fusion de modules. Rien n'est perdu. */
export function planModuleMerge(
  fromId: string,
  intoId: string,
  w: World,
  modules: Pick<Module, "id" | "objectives">[]
): { ok: true; plan: ModuleMergePlan } | { ok: false; reason: string } {
  if (fromId === intoId) return { ok: false, reason: "Un module ne peut pas fusionner avec lui-même." };
  const from = modules.find((m) => m.id === fromId);
  const into = modules.find((m) => m.id === intoId);
  if (!from || !into) return { ok: false, reason: "Module introuvable." };
  const repoint = (x: string) => (x === fromId ? intoId : x);
  return {
    ok: true,
    plan: {
      ideaUpdates: alive(w.ideas).filter((i) => i.moduleId === fromId).map((i) => ({ id: i.id, moduleId: intoId })),
      screenUpdates: alive(w.screens).filter((s) => s.moduleId === fromId).map((s) => ({ id: s.id, moduleId: intoId })),
      objectUpdates: alive(w.objects)
        .filter((o) => o.sourceModuleId === fromId || o.userModuleIds.includes(fromId))
        .map((o) => {
          const n = normalizeObjectLinks({ sourceModuleId: repoint(o.sourceModuleId), userModuleIds: o.userModuleIds.map(repoint) });
          return { id: o.id, ...n };
        }),
      featureUpdates: alive(w.features ?? [])
        .filter((f) => f.primaryModuleId === fromId || f.moduleIds.includes(fromId))
        .map((f) => {
          const primaryModuleId = f.primaryModuleId === fromId ? intoId : f.primaryModuleId;
          return { id: f.id, primaryModuleId, moduleIds: [...new Set(f.moduleIds.map(repoint))].filter((m) => m !== primaryModuleId) };
        }),
      intoObjectives: [...into.objectives, ...from.objectives.filter((x) => !into.objectives.includes(x))]
    }
  };
}

/** Fusion de mots-clés : remplace `from` par `into` sans doublon. */
export function mergeTag(tags: string[], from: string, into: string): string[] {
  return [...new Set(tags.map((t) => (t === from ? into : t)))];
}

/** Liste des mots-clés avec leur nombre d'utilisations, triée alphabétiquement. */
export function tagCounts(ideas: Pick<Idea, "tags" | "deletedAt">[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const i of alive(ideas)) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => a.tag.localeCompare(b.tag, "fr"));
}
