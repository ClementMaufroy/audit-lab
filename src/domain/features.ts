/**
 * Fonctionnalités et spécifications (V2, lot 6).
 * Cycle de vie distinct de celui des idées (dossier §3.3).
 */
import { CERTAINTIES, SPEC_FIELDS, type Certainty, type Feature, type FeatureStatus, type SpecField } from "./schemas";

export const FEATURE_STATUS_LABELS: Record<FeatureStatus, string> = {
  toSpecify: "À spécifier",
  specifying: "Spécification en cours",
  specValidated: "Spécification validée",
  ready: "Prête à développer",
  inDev: "En développement",
  inTest: "En test",
  done: "Terminée"
};

export const SPEC_LABELS: Record<SpecField, { label: string; hint: string }> = {
  objective: { label: "Objectif métier", hint: "Pourquoi cette fonctionnalité ? Quel problème d'audit résout-elle ?" },
  users: { label: "Utilisateurs concernés", hint: "Qui l'utilise : auditeur, chef de mission, responsable de l'audit, audité…" },
  preconditions: { label: "Conditions préalables", hint: "Ce qui doit exister ou être vrai avant (ex. la mission est créée)." },
  trigger: { label: "Déclencheur", hint: "Ce qui lance la fonctionnalité (un bouton, une date, un changement de statut…)." },
  behavior: { label: "Comportement attendu", hint: "Ce que fait le logiciel, étape par étape." },
  businessRules: { label: "Règles de gestion", hint: "Calculs, contrôles, interdictions, valeurs par défaut." },
  interactions: { label: "Interactions avec les autres fonctionnalités", hint: "Ce qu'elle utilise ou alimente ailleurs." },
  edgeCases: { label: "Cas particuliers", hint: "Exceptions, erreurs, situations limites." }
};

export const CERTAINTY_LABELS: Record<Certainty, string> = {
  validated: "Validé",
  hypothesis: "Hypothèse",
  open: "À arbitrer"
};

export const CERTAINTY_KEYS = [...SPEC_FIELDS, "objectIds", "acceptanceCriteria"] as const;
export type CertaintyKey = (typeof CERTAINTY_KEYS)[number];

export function formatFeatureRef(n: number): string {
  if (!Number.isInteger(n) || n < 1) throw new Error("Le numéro de fonctionnalité doit être un entier positif.");
  return `FN-${String(n).padStart(4, "0")}`;
}

type SpecView = Pick<Feature, "spec" | "acceptanceCriteria" | "objectIds" | "certainty">;

export function certaintyOf(f: SpecView, key: CertaintyKey): Certainty {
  const c = f.certainty[key];
  return c && (CERTAINTIES as readonly string[]).includes(c) ? c : "hypothesis";
}

/** Complétude : 8 rubriques + données nécessaires + critères d'acceptation. */
export function specCompleteness(f: SpecView): { filled: number; total: number; percent: number; missing: string[] } {
  const parts: { ok: boolean; label: string }[] = [
    ...SPEC_FIELDS.map((k) => ({ ok: f.spec[k].trim().length > 0, label: SPEC_LABELS[k].label })),
    { ok: f.objectIds.length > 0, label: "Données nécessaires" },
    { ok: f.acceptanceCriteria.length > 0, label: "Critères d'acceptation" }
  ];
  const filled = parts.filter((p) => p.ok).length;
  return { filled, total: parts.length, percent: Math.round((filled / parts.length) * 100), missing: parts.filter((p) => !p.ok).map((p) => p.label) };
}

/** Rubriques encore marquées « à arbitrer ». */
export function openPoints(f: SpecView): CertaintyKey[] {
  return CERTAINTY_KEYS.filter((k) => certaintyOf(f, k) === "open");
}

/**
 * Conditions pour valider une spécification : objectif, comportement attendu, au moins un critère
 * d'acceptation, et plus aucune rubrique « à arbitrer ». Les autres rubriques ne sont pas imposées.
 */
export function canValidateSpec(f: SpecView): { ok: true } | { ok: false; reasons: string[] } {
  const reasons: string[] = [];
  if (!f.spec.objective.trim()) reasons.push("l'objectif métier est vide");
  if (!f.spec.behavior.trim()) reasons.push("le comportement attendu est vide");
  if (f.acceptanceCriteria.length === 0) reasons.push("aucun critère d'acceptation");
  const open = openPoints(f);
  if (open.length) reasons.push(`${open.length} rubrique(s) encore « à arbitrer »`);
  return reasons.length ? { ok: false, reasons } : { ok: true };
}

const RANK: Record<FeatureStatus, number> = { toSpecify: 0, specifying: 1, specValidated: 2, ready: 3, inDev: 4, inTest: 5, done: 6 };

export function statusRank(s: FeatureStatus): number {
  return RANK[s];
}

/**
 * Règles de passage d'un statut à l'autre.
 * - « Spécification validée » et au-delà : la spécification doit être validable.
 * - « Prête à développer » et au-delà : la spécification doit avoir été validée auparavant.
 * - « Terminée » : uniquement depuis « En test » (validation explicite, tracée).
 * - « En développement » : les fonctionnalités nécessaires (dépendances « nécessite ») doivent être au moins en test.
 */
export function canChangeFeatureStatus(
  f: SpecView & { status: FeatureStatus },
  to: FeatureStatus,
  blockers: string[] = []
): { ok: true } | { ok: false; reason: string } {
  if (f.status === to) return { ok: false, reason: "Le statut est déjà celui-ci." };
  if (RANK[to] >= RANK.specValidated) {
    const v = canValidateSpec(f);
    if (!v.ok) return { ok: false, reason: `Spécification incomplète : ${v.reasons.join(", ")}.` };
  }
  if (RANK[to] >= RANK.ready && RANK[f.status] < RANK.specValidated) {
    return { ok: false, reason: "Validez d'abord la spécification." };
  }
  if (to === "done" && f.status !== "inTest") return { ok: false, reason: "« Terminée » n'est possible qu'après « En test »." };
  if (RANK[to] >= RANK.inDev && RANK[f.status] < RANK.inDev && blockers.length) {
    return { ok: false, reason: `Fonctionnalité(s) nécessaire(s) pas encore prête(s) : ${blockers.join(", ")}.` };
  }
  return { ok: true };
}

/** Une fonctionnalité est « spécifiée » à partir de « Spécification validée ». */
export function isSpecified(s: FeatureStatus): boolean {
  return RANK[s] >= RANK.specValidated;
}
