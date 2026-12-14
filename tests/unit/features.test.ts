import { describe, expect, it } from "vitest";
import { buildFeatureExport } from "../../src/domain/featureExport";
import { blockersOf, dependencyLevels, developmentOrder, isDuplicate, wouldCreateCycle } from "../../src/domain/dependencies";
import { canChangeFeatureStatus, canValidateSpec, formatFeatureRef, openPoints, specCompleteness } from "../../src/domain/features";
import { canDeleteModule, canDeleteObject, canDeleteScreen, planModuleMerge } from "../../src/domain/integrity";
import { featureSchema, type Feature } from "../../src/domain/schemas";

const meta = { createdAt: 1, createdBy: "c", updatedAt: 1, updatedBy: "c" };
const feat = (o: Partial<Feature> = {}): Feature => featureSchema.parse({ id: "f", ref: "FN-0001", title: "Générer le rapport", ...meta, ...o });
const fullSpec = { objective: "Gagner du temps", users: "", preconditions: "", trigger: "", behavior: "Assemble le rapport", businessRules: "", interactions: "", edgeCases: "" };

describe("fonctionnalités : spécification", () => {
  it("formate la référence", () => expect(formatFeatureRef(12)).toBe("FN-0012"));
  it("mesure la complétude sur 10 éléments", () => {
    const c = specCompleteness(feat({ spec: fullSpec, acceptanceCriteria: ["Le rapport reprend les constats"] }));
    expect(c).toMatchObject({ filled: 3, total: 10, percent: 30 });
    expect(c.missing).toContain("Données nécessaires");
  });
  it("exige objectif, comportement et un critère pour valider", () => {
    const v = canValidateSpec(feat());
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.reasons).toHaveLength(3);
    expect(canValidateSpec(feat({ spec: fullSpec, acceptanceCriteria: ["x"] })).ok).toBe(true);
  });
  it("refuse la validation tant qu'une rubrique est « à arbitrer »", () => {
    const f = feat({ spec: fullSpec, acceptanceCriteria: ["x"], certainty: { trigger: "open" } });
    expect(openPoints(f)).toEqual(["trigger"]);
    expect(canValidateSpec(f).ok).toBe(false);
  });
});

describe("fonctionnalités : cycle de vie", () => {
  const ready = feat({ spec: fullSpec, acceptanceCriteria: ["x"] });
  it("bloque le passage en « validée » si la spécification est incomplète", () => {
    expect(canChangeFeatureStatus(feat(), "specValidated").ok).toBe(false);
    expect(canChangeFeatureStatus(ready, "specValidated").ok).toBe(true);
  });
  it("impose de valider la spécification avant « prête à développer »", () => {
    expect(canChangeFeatureStatus(ready, "ready").ok).toBe(false);
    expect(canChangeFeatureStatus({ ...ready, status: "specValidated" }, "ready").ok).toBe(true);
  });
  it("n'autorise « terminée » qu'après « en test »", () => {
    expect(canChangeFeatureStatus({ ...ready, status: "inDev" }, "done").ok).toBe(false);
    expect(canChangeFeatureStatus({ ...ready, status: "inTest" }, "done").ok).toBe(true);
  });
  it("bloque le développement si une fonctionnalité nécessaire n'est pas prête", () => {
    expect(canChangeFeatureStatus({ ...ready, status: "ready" }, "inDev", ["FN-0002"]).ok).toBe(false);
    expect(canChangeFeatureStatus({ ...ready, status: "ready" }, "inDev", []).ok).toBe(true);
  });
  it("autorise un retour en arrière", () => {
    expect(canChangeFeatureStatus({ ...ready, status: "inDev" }, "specifying").ok).toBe(true);
  });
});

describe("dépendances", () => {
  const d = (from: string, to: string, type: "requires" | "sharesData" | "impacts" = "requires") => ({ fromFeatureId: from, toFeatureId: to, type, deletedAt: null });
  const deps = [d("a", "b"), d("b", "c"), d("a", "d", "sharesData")];
  const f = (id: string, status: Feature["status"] = "toSpecify") => ({ id, ref: `FN-000${id.charCodeAt(0) - 96}`, title: id, status, deletedAt: null });
  it("détecte les boucles « nécessite »", () => {
    expect(wouldCreateCycle(deps, "c", "a")).toBe(true);
    expect(wouldCreateCycle(deps, "a", "a")).toBe(true);
    expect(wouldCreateCycle(deps, "d", "a")).toBe(false); // « partage des données » ne compte pas
  });
  it("repère les doublons", () => expect(isDuplicate(deps, "a", "b", "requires")).toBe(true));
  it("liste les prérequis pas encore en test", () => {
    expect(blockersOf("a", deps, [f("a"), f("b", "inDev")]).map((x) => x.id)).toEqual(["b"]);
    expect(blockersOf("a", deps, [f("a"), f("b", "inTest")])).toEqual([]);
  });
  it("calcule niveaux et ordre de développement", () => {
    const features = [f("a"), f("b"), f("c"), f("d")];
    expect(Object.fromEntries(dependencyLevels(features, deps))).toEqual({ a: 2, b: 1, c: 0, d: 0 });
    expect(developmentOrder(features, deps).map((x) => x.id)).toEqual(["c", "d", "b", "a"]);
  });
});

describe("intégrité étendue aux fonctionnalités", () => {
  const w = {
    ideas: [], modules: [], objects: [], screens: [{ id: "e1", parentId: null, templateId: null, moduleId: null, objectIds: [], deletedAt: null }],
    features: [{ id: "f1", primaryModuleId: "m1", moduleIds: ["m2"], screenId: "e1", objectIds: ["o1"], deletedAt: null }]
  };
  it("protège modules, données et écrans utilisés par une fonctionnalité", () => {
    expect(canDeleteModule("m2", w).ok).toBe(false);
    expect(canDeleteObject("o1", [], [], w.features).ok).toBe(false);
    expect(canDeleteScreen("e1", w).ok).toBe(false);
  });
  it("reporte les fonctionnalités lors d'une fusion", () => {
    const r = planModuleMerge("m1", "m2", w, [{ id: "m1", objectives: [] }, { id: "m2", objectives: [] }]);
    expect(r.ok && r.plan.featureUpdates).toEqual([{ id: "f1", primaryModuleId: "m2", moduleIds: [] }]);
  });
});


describe("export complet pour Claude", () => {
  const m = { createdAt: 1, createdBy: "c", updatedAt: 1, updatedBy: "c", deletedAt: null, schemaVersion: 1 as const };
  const fa = feat({ id: "a", ref: "FN-0001", title: "Rapport Word", spec: fullSpec, acceptanceCriteria: ["Reprend les constats"], objectIds: ["o1"], primaryModuleId: "rap", auditStepId: "s1", certainty: { objective: "validated", trigger: "open" } });
  const fb = feat({ id: "b", ref: "FN-0002", title: "Fiche constat" });
  const data = {
    features: [fa, fb], ideas: [], screens: [], templates: [],
    modules: [{ id: "rap", name: "Rapports", short: "RA", description: "", objectives: [], color: "#EA580C", bandId: null, order: 1, ...m }, { id: "cst", name: "Constats", short: "CR", description: "", objectives: [], color: "#CA8A04", bandId: null, order: 2, ...m }],
    objects: [{ id: "o1", name: "Constat", description: "", sourceModuleId: "cst", userModuleIds: ["rap"], ...m }],
    dependencies: [{ id: "d1", fromFeatureId: "a", toFeatureId: "b", type: "requires" as const, note: "", ...m }],
    context: { id: "context", vision: "Un outil simple", constraints: ["Application web"], decisions: [], ...m },
    auditSteps: [{ id: "s1", name: "Rédaction du rapport", order: 1, ...m }]
  };
  const md = buildFeatureExport(data, ["a", "b"], 0);
  it("indique l'étape du processus d'audit", () => {
    expect(md).toContain("Étape du processus d'audit : Rédaction du rapport");
  });
  it("ordonne les prérequis d'abord", () => {
    expect(md.indexOf("1. FN-0002")).toBeGreaterThan(0);
    expect(md.indexOf("2. FN-0001")).toBeGreaterThan(md.indexOf("1. FN-0002"));
  });
  it("marque la certitude de chaque rubrique et liste les points à arbitrer", () => {
    expect(md).toContain("**Objectif métier** [VALIDÉ]");
    expect(md).toContain("**Déclencheur** [À ARBITRER]");
    expect(md).toContain("### Points à arbitrer avant de développer");
  });
  it("rappelle la source unique et le contexte", () => {
    expect(md).toContain("Constat — source : Constats (lecture seule)");
    expect(md).toContain("- Application web");
    expect(md).toContain("- [ ] Reprend les constats");
  });
});

describe("suivi de projet", () => {
  it("calcule avancement, blocages et répartition", async () => {
    const { trackingStats } = await import("../../src/domain/tracking");
    const fs = [
      feat({ id: "a", status: "done", primaryModuleId: "m1" }),
      feat({ id: "b", status: "ready", primaryModuleId: "m1", certainty: { trigger: "open" } }),
      feat({ id: "c", status: "toSpecify" })
    ];
    const deps = [{ fromFeatureId: "b", toFeatureId: "c", type: "requires" as const, deletedAt: null }];
    const s = trackingStats(fs, deps, [{ id: "m1" }]);
    expect(s).toMatchObject({ total: 3, done: 1, ready: 1, specified: 2, progress: 33, openPoints: 1, blocked: 1 });
    expect(s.byModule).toEqual([{ moduleId: "m1", total: 2, done: 1 }, { moduleId: null, total: 1, done: 0 }]);
  });
});

describe("étapes du processus d'audit sur les fonctionnalités", () => {
  const meta = { deletedAt: null };
  it("calcule la couverture modules × étapes et signale les étapes non couvertes", async () => {
    const { coverageMatrix } = await import("../../src/domain/tracking");
    const fs = [
      { primaryModuleId: "m1", auditStepId: "s1", ...meta },
      { primaryModuleId: "m1", auditStepId: "s1", ...meta },
      { primaryModuleId: "m2", auditStepId: null, ...meta },
      { primaryModuleId: null, auditStepId: "s1", ...meta },
      { primaryModuleId: "m1", auditStepId: "s2", deletedAt: 1 } // à la corbeille : ignorée
    ];
    const c = coverageMatrix(fs, [{ id: "m1" }, { id: "m2" }], [{ id: "s1" }, { id: "s2" }]);
    expect(c.steps).toEqual(["s1", "s2", null]);
    expect(c.rows.map((r) => [r.moduleId, r.cells])).toEqual([["m1", [2, 0, 0]], ["m2", [0, 0, 1]], [null, [1, 0, 0]]]);
    expect(c.stepTotals).toEqual([3, 0, 1]);
    expect(c.uncoveredSteps).toEqual(["s2"]);
  });
  it("une étape utilisée par une fonctionnalité ne peut pas être supprimée", async () => {
    const { canDeleteAuditStep } = await import("../../src/domain/integrity");
    const world = { ideas: [], modules: [], objects: [], screens: [], features: [{ id: "f", primaryModuleId: null, moduleIds: [], screenId: null, objectIds: [], auditStepId: "s1", deletedAt: null }] };
    expect(canDeleteAuditStep("s1", world).ok).toBe(false);
    expect(canDeleteAuditStep("s2", world).ok).toBe(true);
  });
  it("le mur filtre par étape d'audit", async () => {
    const { EMPTY_FILTERS, filterIdeas } = await import("../../src/domain/ideaFilters");
    const base = { ref: "IDEE-0001", title: "x", description: "", tags: [], status: "new" as const, priority: null, createdBy: "c", needsDecision: false, moduleId: null };
    const list = [{ ...base, auditStepId: "s1" }, { ...base, auditStepId: null }];
    expect(filterIdeas(list, { ...EMPTY_FILTERS, step: "s1" })).toHaveLength(1);
    expect(filterIdeas(list, { ...EMPTY_FILTERS, step: "none" })).toHaveLength(1);
  });
});
