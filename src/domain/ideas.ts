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

// ---------------------------------------------------------------- Lot 1 : classification et discussion

export type Check<T = undefined> = { ok: true; value: T } | { ok: false; reason: string };

/** Nettoie un mot-clé saisi : espaces superflus, « # » initial retiré, casse conservée. */
export function normalizeTag(raw: string): string {
  return raw.trim().replace(/^#+/, "").replace(/\s+/g, " ").trim();
}

/** Ajoute un mot-clé s'il est valide et absent (comparaison sans accents ni casse). */
export function addTag(tags: string[], raw: string): Check<string[]> {
  const tag = normalizeTag(raw);
  if (!tag) return { ok: false, reason: "Le mot-clé est vide." };
  if (tag.length > 40) return { ok: false, reason: "Un mot-clé fait 40 caractères au plus." };
  if (tags.some((t) => fold(t) === fold(tag))) return { ok: false, reason: "Ce mot-clé est déjà présent." };
  return { ok: true, value: [...tags, tag] };
}

/** Un lien de document : libellé obligatoire, adresse http(s) valide. */
export function validateLink(label: string, url: string): Check<{ label: string; url: string }> {
  const l = label.trim();
  const u = url.trim();
  if (!l) return { ok: false, reason: "Donnez un libellé au lien." };
  if (l.length > 200) return { ok: false, reason: "Le libellé fait 200 caractères au plus." };
  let parsed: URL;
  try {
    parsed = new URL(u);
  } catch {
    return { ok: false, reason: "L'adresse doit commencer par https:// (ou http://)." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "L'adresse doit commencer par https:// (ou http://)." };
  }
  return { ok: true, value: { label: l, url: parsed.toString() } };
}

/** « Arbitrage requis » impose une question à trancher. */
export function validateDecision(needsDecision: boolean, question: string): Check<{ needsDecision: boolean; decisionQuestion: string }> {
  const q = question.trim();
  if (needsDecision && !q) return { ok: false, reason: "Formulez la question à trancher." };
  if (q.length > 1000) return { ok: false, reason: "La question fait 1000 caractères au plus." };
  return { ok: true, value: { needsDecision, decisionQuestion: needsDecision ? q : "" } };
}

interface CommentLike {
  id: string;
  parentId: string | null;
  deletedAt: number | null;
  createdAt: number;
}

/**
 * Organise les commentaires en fils (un niveau de réponses), du plus ancien au plus récent.
 * Un commentaire supprimé reste visible (« Commentaire supprimé ») seulement s'il a des réponses actives.
 */
export function buildThreads<T extends CommentLike>(comments: T[]): { comment: T; replies: T[] }[] {
  const byDate = [...comments].sort((a, b) => a.createdAt - b.createdAt);
  const tops = byDate.filter((c) => c.parentId === null || !byDate.some((p) => p.id === c.parentId));
  return tops
    .map((comment) => ({
      comment,
      replies: byDate.filter((r) => r.parentId === comment.id && r.id !== comment.id && r.deletedAt === null)
    }))
    .filter((t) => t.comment.deletedAt === null || t.replies.length > 0);
}

export function activeCommentCount(comments: CommentLike[]): number {
  return comments.filter((c) => c.deletedAt === null).length;
}
