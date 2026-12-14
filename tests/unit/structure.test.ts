import { describe, expect, it } from "vitest";
import { SEED_SCREENS, SEED_STRUCTURE, moduleShort, moveInOrder, nextColor, nextOrder } from "../../src/domain/structure";

describe("proposition de départ", () => {
  const moduleKeys = new Set(SEED_STRUCTURE.modules.map((m) => m.key));
  it("chaque module est rangé dans une étape existante", () => {
    const bands = new Set(SEED_STRUCTURE.bands.map((b) => b.key));
    expect(SEED_STRUCTURE.modules.every((m) => bands.has(m.band))).toBe(true);
  });
  it("chaque objet métier a une source existante, jamais lectrice d'elle-même", () => {
    for (const o of SEED_STRUCTURE.objects) {
      expect(moduleKeys.has(o.source)).toBe(true);
      expect(o.users.every((u) => moduleKeys.has(u) && u !== o.source)).toBe(true);
    }
  });
  it("n'a pas de doublon de nom", () => {
    const names = SEED_STRUCTURE.objects.map((o) => o.name);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(SEED_STRUCTURE.modules.map((m) => m.name)).size).toBe(SEED_STRUCTURE.modules.length);
  });
});

describe("outils d'ordre et d'apparence", () => {
  it("calcule l'abréviation d'un module", () => {
    expect(moduleShort("Suivi des recommandations")).toBe("SR");
    expect(moduleShort("Rapports")).toBe("RA");
    expect(moduleShort("  ")).toBe("??");
  });
  it("place un nouvel élément en dernier", () => {
    expect(nextOrder([{ order: 3 }, { order: 1 }])).toBe(4);
    expect(nextOrder([])).toBe(1);
  });
  it("échange avec le voisin et renumérote", () => {
    const items = [{ id: "a", order: 1, name: "A" }, { id: "b", order: 2, name: "B" }, { id: "c", order: 3, name: "C" }];
    expect(moveInOrder(items, "c", -1)).toEqual([{ id: "c", order: 2 }, { id: "b", order: 3 }]);
    expect(moveInOrder(items, "a", -1)).toBeNull();
    expect(moveInOrder(items, "c", 1)).toBeNull();
  });
  it("corrige des positions en doublon", () => {
    const items = [{ id: "a", order: 1, name: "A" }, { id: "b", order: 1, name: "B" }];
    expect(moveInOrder(items, "b", -1)).toEqual([{ id: "a", order: 2 }]); // seul ce qui change est écrit
  });
  it("fait tourner les couleurs", () => {
    expect(nextColor("#4f46e5")).toBe("#0891B2");
    expect(nextColor("#000000")).toBe("#4F46E5");
  });
});


describe("proposition de départ des écrans", () => {
  const keys = new Set(SEED_SCREENS.screens.map((s) => s.key));
  const templates = new Set(SEED_SCREENS.templates.map((t) => t.key));
  const moduleNames = new Set(SEED_STRUCTURE.modules.map((m) => m.name));
  const objectNames = new Set(SEED_STRUCTURE.objects.map((o) => o.name));
  it("référence des parents et des gabarits existants, sans cycle", () => {
    for (const s of SEED_SCREENS.screens) {
      expect(s.parent === null || keys.has(s.parent)).toBe(true);
      expect(templates.has(s.template)).toBe(true);
    }
    // les parents sont toujours déclarés avant leurs enfants : pas de cycle possible
    const seen = new Set<string>();
    for (const s of SEED_SCREENS.screens) {
      expect(s.parent === null || seen.has(s.parent)).toBe(true);
      seen.add(s.key);
    }
  });
  it("désigne des modules et objets métier de la proposition de départ", () => {
    for (const s of SEED_SCREENS.screens) {
      expect(s.module === null || moduleNames.has(s.module)).toBe(true);
      expect(s.objects.every((o) => objectNames.has(o))).toBe(true);
    }
  });
});
