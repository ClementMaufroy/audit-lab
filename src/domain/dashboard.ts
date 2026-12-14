/**
 * Indicateurs du tableau de bord (lot 5).
 */
import { IDEA_STATUSES, type Idea, type IdeaStatus, type Module } from "./schemas";
import { maturityPercent } from "./workflows";

type DashIdea = Pick<Idea, "id" | "status" | "moduleId" | "needsDecision" | "createdAt" | "deletedAt">;

export interface DashboardStats {
  total: number;
  thisWeek: number;
  validated: number; // besoins validés, transformés compris
  transformed: number;
  maturity: number;
  byStatus: { status: IdeaStatus; count: number }[];
  byModule: { moduleId: string | null; count: number }[]; // modules dans l'ordre, puis « non classées »
  toArbitrate: string[]; // identifiants, plus anciennes d'abord
  latest: string[]; // 5 plus récentes
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function dashboardStats(ideas: DashIdea[], modules: Pick<Module, "id">[], now: number): DashboardStats {
  const live = ideas.filter((i) => i.deletedAt === null);
  const count = (s: IdeaStatus) => live.filter((i) => i.status === s).length;
  const unclassified = live.filter((i) => i.moduleId === null || !modules.some((m) => m.id === i.moduleId)).length;
  return {
    total: live.length,
    thisWeek: live.filter((i) => now - i.createdAt < WEEK_MS).length,
    validated: count("validated") + count("transformed"),
    transformed: count("transformed"),
    maturity: maturityPercent(live.map((i) => i.status)),
    byStatus: IDEA_STATUSES.map((status) => ({ status, count: count(status) })),
    byModule: [
      ...modules.map((m) => ({ moduleId: m.id as string | null, count: live.filter((i) => i.moduleId === m.id).length })),
      ...(unclassified ? [{ moduleId: null, count: unclassified }] : [])
    ],
    toArbitrate: live.filter((i) => i.needsDecision && i.status !== "rejected").sort((a, b) => a.createdAt - b.createdAt).map((i) => i.id),
    latest: [...live].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map((i) => i.id)
  };
}
