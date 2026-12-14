import { describe, expect, it } from "vitest";
import { detectEditConflict } from "../../src/domain/concurrency";

describe("édition à plusieurs d'une même rubrique", () => {
  it("enregistre sans alerte si personne n'a modifié entre-temps", () => {
    expect(detectEditConflict("v1", "v1", "ma version")).toBe("safe");
    expect(detectEditConflict("v1", " v1 ", "ma version")).toBe("safe");
  });
  it("ne signale rien si le collègue a écrit exactement la même chose", () => {
    expect(detectEditConflict("v1", "texte commun", "texte commun")).toBe("identical");
  });
  it("signale un conflit si la rubrique a changé pendant la saisie", () => {
    expect(detectEditConflict("v1", "version de Vincent", "ma version")).toBe("conflict");
    expect(detectEditConflict("", "rempli par Vincent", "rempli par moi")).toBe("conflict");
  });
});
