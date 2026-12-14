/**
 * Recherche, filtres, tri et présence pour le mur d'idées (lot 2).
 */
import { fold, matchesSearch } from "./ideas";
import { IDEA_STATUSES, PRIORITIES, type Idea, type IdeaStatus, type Priority } from "./schemas";

export interface IdeaFilters {
  q: string;
  status: IdeaStatus | "";
  priority: Priority | "none" | "";
  author: string; // uid ou ""
  tag: string; // mot-clé ou ""
  decision: boolean; // seulement « arbitrage requis »
  module: string; // identifiant de module, "none" pour « non classées », ou ""
  step: string; // identifiant d'étape d'audit, "none" pour « sans étape », ou ""
}

export const EMPTY_FILTERS: IdeaFilters = { q: "", status: "", priority: "", author: "", tag: "", decision: false, module: "", step: "" };

export function hasActiveFilters(f: IdeaFilters): boolean {
  return f.q.trim() !== "" || f.status !== "" || f.priority !== "" || f.author !== "" || f.tag !== "" || f.decision || f.module !== "" || f.step !== "";
}

type FilterableIdea = Pick<Idea, "ref" | "title" | "description" | "tags" | "status" | "priority" | "createdBy" | "needsDecision" | "moduleId"> & { auditStepId?: string | null };

export function filterIdeas<T extends FilterableIdea>(ideas: T[], f: IdeaFilters): T[] {
  return ideas.filter(
    (i) =>
      matchesSearch(i, f.q) &&
      (f.status === "" || i.status === f.status) &&
      (f.priority === "" || (f.priority === "none" ? i.priority === null : i.priority === f.priority)) &&
      (f.author === "" || i.createdBy === f.author) &&
      (f.tag === "" || i.tags.some((t) => fold(t) === fold(f.tag))) &&
      (!f.decision || i.needsDecision) &&
      (f.module === "" || (f.module === "none" ? i.moduleId === null : i.moduleId === f.module)) &&
      (f.step === "" || (f.step === "none" ? (i.auditStepId ?? null) === null : i.auditStepId === f.step))
  );
}

export const SORT_KEYS = ["ref", "title", "status", "priority", "author", "comments", "created"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";

type SortableIdea = Pick<Idea, "ref" | "title" | "status" | "priority" | "createdBy" | "commentCount" | "createdAt">;

/**
 * Tri stable. Statuts et priorités suivent l'ordre du cycle (pas l'ordre alphabétique) ;
 * « priorité à définir » est toujours en dernier.
 */
export function sortIdeas<T extends SortableIdea>(ideas: T[], key: SortKey, dir: SortDir, authorName: (uid: string) => string): T[] {
  const sign = dir === "asc" ? 1 : -1;
  const refNum = (r: string) => Number(r.replace(/\D/g, "")) || 0;
  const cmp = (a: T, b: T): number => {
    switch (key) {
      case "ref": return sign * (refNum(a.ref) - refNum(b.ref));
      case "title": return sign * a.title.localeCompare(b.title, "fr");
      case "status": return sign * (IDEA_STATUSES.indexOf(a.status) - IDEA_STATUSES.indexOf(b.status));
      case "priority": {
        if (a.priority === b.priority) return 0;
        if (a.priority === null) return 1;
        if (b.priority === null) return -1;
        return sign * (PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority));
      }
      case "author": return sign * authorName(a.createdBy).localeCompare(authorName(b.createdBy), "fr");
      case "comments": return sign * (a.commentCount - b.commentCount);
      case "created": return sign * (a.createdAt - b.createdAt);
    }
  };
  return ideas.map((x, k) => [x, k] as const).sort((p, q) => cmp(p[0], q[0]) || p[1] - q[1]).map((p) => p[0]);
}

/** Durée pendant laquelle un signal de présence reste valable. */
export const PRESENCE_TTL_MS = 2 * 60 * 1000;

/** Membres qui consultent cette fiche en ce moment (hors soi-même). */
export function activeViewers(
  presences: { id: string; ideaId: string | null; at: number }[],
  ideaId: string,
  selfUid: string,
  now: number
): string[] {
  return presences.filter((p) => p.id !== selfUid && p.ideaId === ideaId && now - p.at < PRESENCE_TTL_MS).map((p) => p.id);
}
