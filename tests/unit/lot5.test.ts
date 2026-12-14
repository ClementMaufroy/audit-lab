import { describe, expect, it } from "vitest";
import { backupFileName, backupSchema, makeBackup, summarizeBackup } from "../../src/domain/backupFormat";
import { dashboardStats } from "../../src/domain/dashboard";
import { DEFAULT_EXPORT_STATUSES, buildMarkdownExport, ideaTag } from "../../src/domain/markdownExport";
import { ideaSchema, type Idea } from "../../src/domain/schemas";

const base = { createdAt: 1, createdBy: "c", updatedAt: 1, updatedBy: "c" };
const mkIdea = (o: Partial<Idea> & { id: string; ref: string; title: string }): Idea => ideaSchema.parse({ ...base, ...o });

describe("tableau de bord", () => {
  const now = 10 * 24 * 3600 * 1000;
  const ideas = [
    { id: "a", status: "validated" as const, moduleId: "m1", needsDecision: false, createdAt: now - 1000, deletedAt: null },
    { id: "b", status: "new" as const, moduleId: null, needsDecision: true, createdAt: 5, deletedAt: null },
    { id: "c", status: "rejected" as const, moduleId: "m1", needsDecision: true, createdAt: 6, deletedAt: null },
    { id: "d", status: "transformed" as const, moduleId: "m1", needsDecision: false, createdAt: 7, deletedAt: 99 }
  ];
  const s = dashboardStats(ideas, [{ id: "m1" }, { id: "m2" }], now);
  it("compte les idées actives, hors corbeille", () => {
    expect(s.total).toBe(3);
    expect(s.thisWeek).toBe(1);
    expect(s.validated).toBe(1);
    expect(s.maturity).toBe(50); // 1 mûre sur 2 non écartées
  });
  it("répartit par module, avec les non classées en dernier", () => {
    expect(s.byModule).toEqual([{ moduleId: "m1", count: 2 }, { moduleId: "m2", count: 0 }, { moduleId: null, count: 1 }]);
  });
  it("liste les arbitrages ouverts (hors idées écartées)", () => {
    expect(s.toArbitrate).toEqual(["b"]);
    expect(s.latest[0]).toBe("a");
  });
});

describe("format de sauvegarde", () => {
  const b = makeBackup("demo", 1_700_000_000_000, { ideas: { i1: { title: "x" } }, modules: {} }, { "ideas/i1": { h1: { at: 1 } } });
  it("produit un fichier valide et relisible", () => {
    expect(backupSchema.parse(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });
  it("rejette un fichier étranger", () => {
    expect(backupSchema.safeParse({ format: "autre" }).success).toBe(false);
  });
  it("résume le contenu", () => {
    expect(summarizeBackup(b)).toEqual([{ collection: "ideas", count: 1 }, { collection: "modules", count: 0 }, { collection: "historique", count: 1 }]);
  });
  it("nomme le fichier par sa date", () => {
    expect(backupFileName(new Date(2026, 11, 14, 9, 5).getTime())).toBe("audit-lab-sauvegarde-2026-12-14-0905.json");
  });
});

describe("export Markdown pour Claude", () => {
  const meta = { ...base, deletedAt: null, schemaVersion: 1 as const };
  const data = {
    ideas: [
      mkIdea({ id: "i1", ref: "IDEE-0001", title: "Générer le rapport", status: "validated", moduleId: "rap", objectIds: ["o1"], problem: "Copier-coller\nlong" }),
      mkIdea({ id: "i2", ref: "IDEE-0002", title: "Plan | annuel", status: "clarify", needsDecision: true, decisionQuestion: "Importer ou intégrer ?" }),
      mkIdea({ id: "i3", ref: "IDEE-0003", title: "Écartée", status: "rejected" })
    ],
    modules: [
      { id: "cst", name: "Constats", short: "CR", description: "", objectives: [], color: "#CA8A04", bandId: "b1", order: 1, ...meta },
      { id: "rap", name: "Rapports", short: "RA", description: "Produire le rapport.", objectives: ["Sans copier-coller"], color: "#EA580C", bandId: "b1", order: 2, ...meta }
    ],
    bands: [{ id: "b1", name: "Réalisation", subtitle: "", order: 1, ...meta }],
    auditSteps: [],
    objects: [{ id: "o1", name: "Constat", description: "Fait, cause", sourceModuleId: "cst", userModuleIds: ["rap"], ...meta }],
    templates: [],
    screens: [],
    memberName: () => "Clément"
  };
  const md = buildMarkdownExport(data, { statuses: DEFAULT_EXPORT_STATUSES, moduleId: "", sections: { structure: true, objects: true, screens: true, ideas: true }, generatedAt: 0 });

  it("marque acquis, hypothèses et arbitrages", () => {
    expect(md).toContain("#### IDEE-0001 — Générer le rapport [VALIDÉ]");
    expect(md).toContain("[À ARBITRER]");
    expect(ideaTag({ status: "new", needsDecision: false })).toBe("[HYPOTHÈSE]");
  });
  it("exprime la règle de source unique comme une contrainte", () => {
    expect(md).toContain("« Constat » n'est créé et modifié que dans « Constats » ; « Rapports » le lisent");
    expect(md).toContain("- Constats → Rapports : Constat");
  });
  it("exclut les idées écartées par défaut et liste les arbitrages", () => {
    expect(md).not.toContain("IDEE-0003");
    expect(md).toContain("## 6. Points restant à arbitrer");
  });
  it("protège la structure Markdown du texte saisi", () => {
    expect(md).toContain("Plan \\| annuel");
    expect(md).toContain("> Copier-coller\n> long");
  });
  it("filtre par module", () => {
    const only = buildMarkdownExport(data, { statuses: DEFAULT_EXPORT_STATUSES, moduleId: "rap", sections: { structure: false, objects: false, screens: false, ideas: true }, generatedAt: 0 });
    expect(only).toContain("IDEE-0001");
    expect(only).not.toContain("IDEE-0002");
    expect(only).not.toContain("## 2.");
  });
});
