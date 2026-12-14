import { describe, expect, it } from "vitest";
import { activeCommentCount, addTag, buildThreads, normalizeTag, validateDecision, validateLink } from "../../src/domain/ideas";

describe("mots-clés", () => {
  it("nettoie la saisie", () => {
    expect(normalizeTag("  #Rapport   annuel ")).toBe("Rapport annuel");
  });
  it("ajoute un mot-clé nouveau", () => {
    expect(addTag(["Word"], "relances")).toEqual({ ok: true, value: ["Word", "relances"] });
  });
  it("refuse un doublon même avec accents ou casse différents", () => {
    expect(addTag(["Échéance"], "echeance").ok).toBe(false);
    expect(addTag(["Word"], "WORD").ok).toBe(false);
  });
  it("refuse un mot-clé vide ou trop long", () => {
    expect(addTag([], "  # ").ok).toBe(false);
    expect(addTag([], "x".repeat(41)).ok).toBe(false);
  });
});

describe("liens", () => {
  it("accepte une adresse https avec libellé", () => {
    const r = validateLink(" Modèle de rapport ", "https://exemple.sharepoint.com/doc");
    expect(r).toEqual({ ok: true, value: { label: "Modèle de rapport", url: "https://exemple.sharepoint.com/doc" } });
  });
  it("refuse un lien sans libellé ou mal formé", () => {
    expect(validateLink("", "https://a.fr").ok).toBe(false);
    expect(validateLink("Doc", "a.fr/doc").ok).toBe(false);
    expect(validateLink("Doc", "javascript:alert(1)").ok).toBe(false);
  });
});

describe("arbitrage", () => {
  it("exige une question quand l'arbitrage est requis", () => {
    expect(validateDecision(true, "  ").ok).toBe(false);
    expect(validateDecision(true, "Intégrer ou importer ?")).toEqual({ ok: true, value: { needsDecision: true, decisionQuestion: "Intégrer ou importer ?" } });
  });
  it("efface la question quand l'arbitrage est levé", () => {
    expect(validateDecision(false, "ancienne question")).toEqual({ ok: true, value: { needsDecision: false, decisionQuestion: "" } });
  });
});

describe("fils de commentaires", () => {
  const c = (id: string, parentId: string | null, createdAt: number, deletedAt: number | null = null) => ({ id, parentId, createdAt, deletedAt });
  it("regroupe les réponses sous leur commentaire, dans l'ordre", () => {
    const threads = buildThreads([c("r2", "a", 4), c("b", null, 2), c("a", null, 1), c("r1", "a", 3)]);
    expect(threads.map((t) => [t.comment.id, t.replies.map((r) => r.id)])).toEqual([["a", ["r1", "r2"]], ["b", []]]);
  });
  it("masque un commentaire supprimé sans réponse, garde celui qui a des réponses", () => {
    const threads = buildThreads([c("a", null, 1, 9), c("b", null, 2, 9), c("r", "b", 3)]);
    expect(threads.map((t) => t.comment.id)).toEqual(["b"]);
  });
  it("masque les réponses supprimées", () => {
    expect(buildThreads([c("a", null, 1), c("r", "a", 2, 9)])[0]?.replies).toEqual([]);
  });
  it("traite une réponse orpheline comme un commentaire principal", () => {
    expect(buildThreads([c("r", "disparu", 1)]).map((t) => t.comment.id)).toEqual(["r"]);
  });
  it("compte les commentaires actifs", () => {
    expect(activeCommentCount([c("a", null, 1), c("b", null, 2, 5), c("r", "a", 3)])).toBe(2);
  });
});
