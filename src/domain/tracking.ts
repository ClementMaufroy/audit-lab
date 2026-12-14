/**
 * Indicateurs du suivi de projet (V3, lot 9). Portent sur les fonctionnalités uniquement.
 */
import { blockersOf } from "./dependencies";
import { isSpecified, openPoints, specCompleteness } from "./features";
import { FEATURE_STATUSES, type AuditStep, type Dependency, type Feature, type FeatureStatus, type Module } from "./schemas";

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

/**
 * Couverture du processus d'audit : nombre de fonctionnalités par module (principal) et par étape d'audit.
 * Une ligne et une colonne « non classé » (clé null) recueillent ce qui n'est pas renseigné.
 * Une étape sans aucune fonctionnalité est signalée : c'est un trou dans la couverture du futur logiciel.
 */
export interface CoverageMatrix {
  steps: (string | null)[];
  rows: { moduleId: string | null; cells: number[]; total: number }[];
  stepTotals: number[];
  uncoveredSteps: string[];
}

export function coverageMatrix(features: Pick<Feature, "primaryModuleId" | "auditStepId" | "deletedAt">[], modules: Pick<Module, "id">[], steps: Pick<AuditStep, "id">[]): CoverageMatrix {
  const live = features.filter((f) => f.deletedAt === null);
  const stepIds = new Set(steps.map((s) => s.id));
  const moduleIds = new Set(modules.map((m) => m.id));
  const stepOf = (f: (typeof live)[number]) => (f.auditStepId && stepIds.has(f.auditStepId) ? f.auditStepId : null);
  const moduleOf = (f: (typeof live)[number]) => (f.primaryModuleId && moduleIds.has(f.primaryModuleId) ? f.primaryModuleId : null);
  const hasNoStep = live.some((f) => stepOf(f) === null);
  const cols: (string | null)[] = [...steps.map((s) => s.id), ...(hasNoStep ? [null] : [])];
  const rowKeys: (string | null)[] = [...modules.map((m) => m.id), null];
  const rows = rowKeys
    .map((moduleId) => {
      const mine = live.filter((f) => moduleOf(f) === moduleId);
      const cells = cols.map((c) => mine.filter((f) => stepOf(f) === c).length);
      return { moduleId, cells, total: mine.length };
    })
    .filter((r) => r.moduleId !== null || r.total > 0);
  const stepTotals = cols.map((_, k) => rows.reduce((n, r) => n + (r.cells[k] ?? 0), 0));
  const uncoveredSteps = steps.filter((_, k) => stepTotals[k] === 0).map((s) => s.id);
  return { steps: cols, rows, stepTotals, uncoveredSteps };
}
