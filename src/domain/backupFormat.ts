/**
 * Format des sauvegardes JSON (lot 5), partagé par l'export dans l'application,
 * la sauvegarde hebdomadaire et la restauration (scripts/).
 */
import { z } from "zod";

export const BACKUP_FORMAT = "audit-lab-backup";
export const BACKUP_VERSION = 1;

/** Collections sauvegardées. `members` est inclus pour mémoire : il n'est jamais restauré automatiquement. */
export const BACKUP_COLLECTIONS = [
  "members", "ideas", "comments", "activity", "counters",
  "modules", "mapBands", "auditSteps", "businessObjects", "templates", "screens",
  "features", "dependencies", "project"
] as const;
export type BackupCollection = (typeof BACKUP_COLLECTIONS)[number];

/** Collections dont les documents ont un sous-dossier `history`. */
export const HISTORY_PARENTS = ["ideas", "modules", "businessObjects", "screens", "templates", "features"] as const;

const docs = z.record(z.string(), z.record(z.string(), z.unknown()));

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.number(),
  projectId: z.string(),
  collections: z.record(z.string(), docs),
  /** Clé : « collection/identifiant » du document parent. */
  history: z.record(z.string(), docs).default({})
});
export type Backup = z.infer<typeof backupSchema>;

export function makeBackup(projectId: string, exportedAt: number, collections: Record<string, Record<string, Record<string, unknown>>>, history: Record<string, Record<string, Record<string, unknown>>>): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, projectId, collections, history };
}

/** Résumé lisible d'une sauvegarde : nombre de documents par collection. */
export function summarizeBackup(b: Backup): { collection: string; count: number }[] {
  const rows = Object.entries(b.collections).map(([collection, d]) => ({ collection, count: Object.keys(d).length }));
  const historyCount = Object.values(b.history).reduce((n, d) => n + Object.keys(d).length, 0);
  return [...rows, { collection: "historique", count: historyCount }];
}

export function backupFileName(exportedAt: number): string {
  const d = new Date(exportedAt);
  const p = (n: number) => String(n).padStart(2, "0");
  return `audit-lab-sauvegarde-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
}
