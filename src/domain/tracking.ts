/**
 * Indicateurs du suivi de projet (V3, lot 9). Portent sur les fonctionnalités uniquement.
 */
import { blockersOf } from "./dependencies";
import { isSpecified, openPoints, specCompleteness } from "./features";
import { FEATURE_STATUSES, type Dependency, type Feature, type FeatureStatus, type Module } from "./schemas";

export interface TrackingStats {
  total: number;
  specified: number;
  ready: number;
  inProgress: number; // en développement ou en test
  done: number;
  progress: number; // % terminées
  avgCompleteness: number;
  openPoints: number;
  blocked: number;
  byStatus: { status: FeatureStatus; count: number }[];
  byModule: { moduleId: string | null; total: number; done: number }[];
}

export function trackingStats(features: Feature[], deps: Pick<Dependency, "fromFeatureId" | "toFeatureId" | "type" | "deletedAt">[], modules: Pick<Module, "id">[]): TrackingStats {
  const live = features.filter((f) => f.deletedAt === null);
  const count = (s: FeatureStatus) => live.filter((f) => f.status === s).length;
  const total = live.length;
  const done = count("done");
  const noModule = live.filter((f) => !f.primaryModuleId || !modules.some((m) => m.id === f.primaryModuleId));
  return {
    total,
    specified: live.filter((f) => isSpecified(f.status)).length,
    ready: count("ready"),
    inProgress: count("inDev") + count("inTest"),
    done,
    progress: total ? Math.round((done / total) * 100) : 0,
    avgCompleteness: total ? Math.round(live.reduce((n, f) => n + specCompleteness(f).percent, 0) / total) : 0,
    openPoints: live.reduce((n, f) => n + openPoints(f).length, 0),
    blocked: live.filter((f) => f.status !== "done" && blockersOf(f.id, deps, live).length > 0).length,
    byStatus: FEATURE_STATUSES.map((status) => ({ status, count: count(status) })),
    byModule: [
      ...modules.map((m) => {
        const mine = live.filter((f) => f.primaryModuleId === m.id);
        return { moduleId: m.id as string | null, total: mine.length, done: mine.filter((f) => f.status === "done").length };
      }).filter((x) => x.total > 0),
      ...(noModule.length ? [{ moduleId: null, total: noModule.length, done: noModule.filter((f) => f.status === "done").length }] : [])
    ]
  };
}
