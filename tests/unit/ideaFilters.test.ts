import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, activeViewers, filterIdeas, hasActiveFilters, sortIdeas } from "../../src/domain/ideaFilters";
import type { IdeaStatus, Priority } from "../../src/domain/schemas";

const idea = (n: number, o: Partial<{ title: string; status: IdeaStatus; priority: Priority | null; createdBy: string; tags: string[]; needsDecision: boolean; commentCount: number; moduleId: string | null }> = {}) => ({
  ref: `IDEE-${String(n).padStart(4, "0")}`,
  title: o.title ?? `Idée ${n}`,
  description: "",
  tags: o.tags ?? [],
  status: o.status ?? "new",
  priority: o.priority === undefined ? null : o.priority,
  createdBy: o.createdBy ?? "c",
  needsDecision: o.needsDecision ?? false,
  moduleId: o.moduleId ?? null,
  commentCount: o.commentCount ?? 0,
  createdAt: n
});

const ideas = [
  idea(1, { title: "Générer le rapport", status: "validated", priority: "must", tags: ["Word"], createdBy: "c", moduleId: "rap" }),
  idea(2, { title: "Relances", status: "new", priority: "should", createdBy: "v", needsDecision: true, commentCount: 3 }),
  idea(3, { title: "Plan d'audit", status: "clarify", priority: "must", createdBy: "v", needsDecision: true }),
  idea(4, { title: "Archivage", status: "rejected", priority: null, createdBy: "m", tags: ["archives"] })
];

describe("filtres du mur", () => {
  it("sans filtre, tout passe", () => {
    expect(filterIdeas(ideas, EMPTY_FILTERS)).toHaveLength(4);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });
  it("combine recherche et filtres", () => {
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, q: "generer" }).map((i) => i.ref)).toEqual(["IDEE-0001"]);
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, priority: "must", decision: true }).map((i) => i.ref)).toEqual(["IDEE-0003"]);
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, author: "v", status: "new" }).map((i) => i.ref)).toEqual(["IDEE-0002"]);
  });
  it("filtre « priorité à définir »", () => {
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, priority: "none" }).map((i) => i.ref)).toEqual(["IDEE-0004"]);
  });
  it("filtre par mot-clé sans tenir compte de la casse", () => {
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, tag: "word" }).map((i) => i.ref)).toEqual(["IDEE-0001"]);
  });
  it("filtre par module, dont « non classées »", () => {
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, module: "rap" }).map((i) => i.ref)).toEqual(["IDEE-0001"]);
    expect(filterIdeas(ideas, { ...EMPTY_FILTERS, module: "none" })).toHaveLength(3);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, module: "none" })).toBe(true);
  });
  it("signale les filtres actifs", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, decision: true })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: "  " })).toBe(false);
  });
});

describe("tri du tableau", () => {
  const name = (uid: string) => ({ c: "Clément", v: "Vincent", m: "Marc" })[uid] ?? uid;
  const refs = (xs: { ref: string }[]) => xs.map((x) => x.ref.slice(-1)).join("");
  it("trie les statuts dans l'ordre du cycle", () => {
    expect(refs(sortIdeas(ideas, "status", "asc", name))).toBe("2314");
  });
  it("met toujours « priorité à définir » en dernier", () => {
    expect(refs(sortIdeas(ideas, "priority", "asc", name))).toBe("1324");
    expect(refs(sortIdeas(ideas, "priority", "desc", name))).toBe("2134");
  });
  it("trie par auteur, références et commentaires", () => {
    expect(refs(sortIdeas(ideas, "author", "asc", name))).toBe("1423");
    expect(refs(sortIdeas(ideas, "ref", "desc", name))).toBe("4321");
    expect(refs(sortIdeas(ideas, "comments", "desc", name))).toBe("2134");
  });
});

describe("présence sur une fiche", () => {
  const now = 1_000_000;
  it("ne retient que les autres membres récemment présents sur cette fiche", () => {
    const presences = [
      { id: "moi", ideaId: "i1", at: now },
      { id: "vincent", ideaId: "i1", at: now - 30_000 },
      { id: "marc", ideaId: "i1", at: now - 5 * 60_000 },
      { id: "julie", ideaId: "i2", at: now }
    ];
    expect(activeViewers(presences, "i1", "moi", now)).toEqual(["vincent"]);
  });
});
