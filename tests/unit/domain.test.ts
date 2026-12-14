import { describe, expect, it } from "vitest";
import { canChangeIdeaStatusManually, maturityPercent } from "../../src/domain/workflows";
import { computeFlows, consumersOf, normalizeObjectLinks, suppliersOf, undeclaredReads } from "../../src/domain/moduleFlows";
import { canSetParent, flattenTree, pathOf } from "../../src/domain/screenTree";
import {
  canDeleteAuditStep, canDeleteBand, canDeleteModule, canDeleteObject, canDeleteScreen, canDeleteTemplate,
  mergeTag, planModuleMerge, tagCounts
} from "../../src/domain/integrity";
import { diffFields, formatIdeaRef, ideaCompleteness, matchesSearch } from "../../src/domain/ideas";
import { ideaSchema } from "../../src/domain/schemas";

const obj = (id: string, source: string, users: string[], deletedAt: number | null = null) =>
  ({ id, sourceModuleId: source, userModuleIds: users, deletedAt });

describe("cycle de vie des idées", () => {
  it("interdit d'entrer manuellement dans « Transformée »", () => {
    expect(canChangeIdeaStatusManually("validated", "transformed").ok).toBe(false);
  });
  it("interdit de sortir manuellement de « Transformée »", () => {
    expect(canChangeIdeaStatusManually("transformed", "new").ok).toBe(false);
  });
  it("autorise les autres transitions", () => {
    expect(canChangeIdeaStatusManually("new", "clarify").ok).toBe(true);
    expect(canChangeIdeaStatusManually("clarify", "rejected").ok).toBe(true);
  });
  it("refuse une transition vers le même statut", () => {
    expect(canChangeIdeaStatusManually("new", "new").ok).toBe(false);
  });
  it("calcule la maturité sans compter les idées écartées", () => {
    expect(maturityPercent(["validated", "transformed", "new", "rejected"])).toBe(67);
    expect(maturityPercent([])).toBe(0);
    expect(maturityPercent(["rejected"])).toBe(0);
  });
});

describe("flux entre modules (source unique, D15)", () => {
  const objects = [obj("constat", "cst", ["rap"]), obj("reco", "cst", ["rap", "sui", "rep"]), obj("plan", "sui", ["rep"]), obj("old", "x", ["y"], 5)];
  it("regroupe les objets par couple source → lecteur", () => {
    const flows = computeFlows(objects);
    expect(flows).toContainEqual({ fromModuleId: "cst", toModuleId: "rap", objectIds: ["constat", "reco"] });
    expect(flows).toHaveLength(4);
  });
  it("ignore les objets supprimés", () => {
    expect(computeFlows(objects).some((f) => f.fromModuleId === "x")).toBe(false);
  });
  it("déduit fournisseurs et consommateurs", () => {
    expect(suppliersOf("rep", objects).sort()).toEqual(["cst", "sui"]);
    expect(consumersOf("cst", objects).sort()).toEqual(["rap", "rep", "sui"]);
  });
  it("retire la source de ses propres lecteurs et les doublons", () => {
    expect(normalizeObjectLinks({ sourceModuleId: "a", userModuleIds: ["a", "b", "b"] }).userModuleIds).toEqual(["b"]);
  });
  it("signale une lecture non déclarée", () => {
    expect(undeclaredReads({ moduleId: "pre", objectIds: ["constat", "reco"] }, objects)).toEqual(["constat", "reco"]);
    expect(undeclaredReads({ moduleId: "rap", objectIds: ["constat"] }, objects)).toEqual([]);
    expect(undeclaredReads({ moduleId: "cst", objectIds: ["constat"] }, objects)).toEqual([]);
    expect(undeclaredReads({ moduleId: null, objectIds: ["constat"] }, objects)).toEqual([]);
  });
});

describe("arborescence des écrans (D16)", () => {
  const s = (id: string, parentId: string | null, order = 0, name = id) => ({ id, name, parentId, order, deletedAt: null });
  const screens = [s("login", null), s("missions", "login"), s("mission", "missions"), s("tests", "mission", 2), s("prep", "mission", 1), s("dash", "login", 5)];
  it("aplatit dans l'ordre parent puis enfants triés", () => {
    expect(flattenTree(screens).map((x) => `${x.screen.id}:${x.depth}`)).toEqual(
      ["login:0", "missions:1", "mission:2", "prep:3", "tests:3", "dash:1"]
    );
  });
  it("empêche les cycles", () => {
    expect(canSetParent(screens, "missions", "tests")).toBe(false);
    expect(canSetParent(screens, "missions", "missions")).toBe(false);
    expect(canSetParent(screens, "tests", "dash")).toBe(true);
    expect(canSetParent(screens, "tests", null)).toBe(true);
  });
  it("calcule le chemin lisible", () => {
    expect(pathOf(screens, "tests")).toEqual(["login", "missions", "mission", "tests"]);
  });
  it("remonte à la racine un écran dont le parent a disparu", () => {
    expect(flattenTree([s("orphan", "ghost")])[0]?.depth).toBe(0);
  });
});

describe("intégrité des référentiels", () => {
  const world = {
    ideas: [{ id: "i1", moduleId: "rap", auditStepId: "s1", deletedAt: null }, { id: "i2", moduleId: "old", auditStepId: null, deletedAt: 1 }],
    modules: [{ id: "rap", bandId: "b1", deletedAt: null }, { id: "cst", bandId: "b1", deletedAt: null }, { id: "empty", bandId: "b2", deletedAt: null }],
    objects: [obj("constat", "cst", ["rap"])],
    screens: [{ id: "e1", parentId: null, templateId: "t1", moduleId: "rap", objectIds: [], deletedAt: null }, { id: "e2", parentId: "e1", templateId: "t1", moduleId: "cst", objectIds: [], deletedAt: null }]
  };
  it("protège un module qui porte des idées ou qui est source d'une donnée", () => {
    expect(canDeleteModule("rap", world).ok).toBe(false);
    expect(canDeleteModule("cst", world).ok).toBe(false);
    expect(canDeleteModule("empty", world).ok).toBe(true);
    expect(canDeleteModule("empty", { ...world, screens: [...world.screens, { id: "e3", parentId: null, templateId: null, moduleId: "empty", objectIds: [], deletedAt: null }] }).ok).toBe(false);
    expect(canDeleteModule("old", world).ok).toBe(true); // seule une idée supprimée y pointe
  });
  it("protège étapes, données, gabarits et écrans utilisés", () => {
    expect(canDeleteBand("b1", world).ok).toBe(false);
    expect(canDeleteBand("b3", world).ok).toBe(true);
    expect(canDeleteAuditStep("s1", world).ok).toBe(false);
    expect(canDeleteObject("constat", [{ objectIds: ["constat"], deletedAt: null }]).ok).toBe(false);
    expect(canDeleteObject("constat", [], [{ objectIds: ["constat"], deletedAt: null }]).ok).toBe(false);
    expect(canDeleteObject("constat", [], []).ok).toBe(true);
    expect(canDeleteTemplate("t1", world).ok).toBe(false);
    expect(canDeleteScreen("e1", world).ok).toBe(false);
    expect(canDeleteScreen("e2", world).ok).toBe(true);
  });
  it("planifie une fusion sans rien perdre", () => {
    const r = planModuleMerge("cst", "rap", world, [{ id: "cst", objectives: ["A", "B"] }, { id: "rap", objectives: ["B", "C"] }]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.plan.screenUpdates).toEqual([{ id: "e2", moduleId: "rap" }]);
    expect(r.plan.objectUpdates).toEqual([{ id: "constat", sourceModuleId: "rap", userModuleIds: [] }]);
    expect(r.plan.intoObjectives).toEqual(["B", "C", "A"]);
  });
  it("refuse de fusionner un module avec lui-même", () => {
    expect(planModuleMerge("rap", "rap", world, [{ id: "rap", objectives: [] }]).ok).toBe(false);
  });
  it("fusionne et compte les mots-clés", () => {
    expect(mergeTag(["word", "Word", "rapport"], "word", "Word")).toEqual(["Word", "rapport"]);
    expect(tagCounts([{ tags: ["b", "a"], deletedAt: null }, { tags: ["a"], deletedAt: null }, { tags: ["z"], deletedAt: 1 }]))
      .toEqual([{ tag: "a", count: 2 }, { tag: "b", count: 1 }]);
  });
});

describe("idées", () => {
  it("formate la référence lisible", () => {
    expect(formatIdeaRef(7)).toBe("IDEE-0007");
    expect(formatIdeaRef(12345)).toBe("IDEE-12345");
    expect(() => formatIdeaRef(0)).toThrow();
  });
  it("mesure la complétude de la fiche", () => {
    expect(ideaCompleteness({ description: "x", problem: " ", desiredBehavior: "y", expectedBenefit: "" })).toEqual({ filled: 2, total: 4, percent: 50 });
  });
  it("recherche sans tenir compte des accents ni de la casse", () => {
    const idea = { ref: "IDEE-0001", title: "Générer le rapport", description: "", tags: ["Word"] };
    expect(matchesSearch(idea, "generer")).toBe(true);
    expect(matchesSearch(idea, "word")).toBe(true);
    expect(matchesSearch(idea, "idee-0001")).toBe(true);
    expect(matchesSearch(idea, "constat")).toBe(false);
  });
  it("calcule les différences pour l'historique", () => {
    expect(diffFields({ title: "a", tags: ["x"] }, { title: "b", tags: ["x"] })).toEqual([{ field: "title", before: "a", after: "b" }]);
  });
  it("valide une idée minimale et applique les valeurs par défaut", () => {
    const idea = ideaSchema.parse({ id: "i1", ref: "IDEE-0001", title: "Titre", createdAt: 1, createdBy: "u", updatedAt: 1, updatedBy: "u" });
    expect(idea.status).toBe("new");
    expect(idea.tags).toEqual([]);
    expect(() => ideaSchema.parse({ ...idea, title: "  " })).toThrow();
  });
});
