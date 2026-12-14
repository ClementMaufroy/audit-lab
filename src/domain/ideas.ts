/**
 * Règles propres aux idées : référence lisible, complétude, recherche.
 */
import type { Idea } from "./schemas";

export function formatIdeaRef(n: number): string {
  if (!Number.isInteger(n) || n < 1) throw new Error("Le numéro d'idée doit être un entier positif.");
  return `IDEE-${String(n).padStart(4, "0")}`;
}

export const IDEA_SECTIONS = [
  { field: "description", label: "Description" },
  { field: "problem", label: "Problème rencontré aujourd'hui" },
  { field: "desiredBehavior", label: "Fonctionnement souhaité" },
  { field: "expectedBenefit", label: "Bénéfice attendu" }
] as const;

export function ideaCompleteness(idea: Pick<Idea, "description" | "problem" | "desiredBehavior" | "expectedBenefit">) {
  const filled = IDEA_SECTIONS.filter((s) => idea[s.field].trim().length > 0).length;
  return { filled, total: IDEA_SECTIONS.length, percent: Math.round((filled / IDEA_SECTIONS.length) * 100) };
}

/** Recherche plein texte simple, insensible à la casse et aux accents. */
export function matchesSearch(idea: Pick<Idea, "ref" | "title" | "description" | "tags">, query: string): boolean {
  const q = fold(query.trim());
  if (!q) return true;
  return fold([idea.ref, idea.title, idea.description, ...idea.tags].join(" ")).includes(q);
}

export function fold(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Différences champ par champ, pour l'historique. */
export function diffFields<T extends Record<string, unknown>>(before: T, after: Partial<T>) {
  return Object.keys(after)
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((k) => ({ field: k, before: before[k] ?? null, after: after[k] ?? null }));
}
