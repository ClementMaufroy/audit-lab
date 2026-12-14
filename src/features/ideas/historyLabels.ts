import type { IdeaStatus, Priority } from "../../domain/schemas";
import { IDEA_STATUS_LABELS, PRIORITY_LABELS } from "../../domain/workflows";

const FIELD_LABELS: Record<string, string> = {
  title: "Titre",
  description: "Description",
  problem: "Problème rencontré aujourd'hui",
  desiredBehavior: "Fonctionnement souhaité",
  expectedBenefit: "Bénéfice attendu",
  status: "Statut",
  priority: "Priorité",
  needsDecision: "Arbitrage requis",
  decisionQuestion: "Question à trancher",
  tags: "Mots-clés",
  links: "Documents liés",
  moduleId: "Module",
  auditStepId: "Étape d'audit",
  objectIds: "Données concernées",
  deletedAt: "Corbeille"
};

const LONG_TEXT = new Set(["description", "problem", "desiredBehavior", "expectedBenefit"]);

function show(field: string, v: unknown, names?: (id: string) => string | undefined): string {
  if (v === null || v === undefined || v === "") return "vide";
  if (field === "status") return IDEA_STATUS_LABELS[v as IdeaStatus] ?? String(v);
  if (field === "priority") return PRIORITY_LABELS[v as Priority] ?? String(v);
  if (field === "needsDecision") return v ? "oui" : "non";
  if (field === "tags" && Array.isArray(v)) return v.length ? v.map((t) => `#${t}`).join(", ") : "aucun";
  if (field === "links" && Array.isArray(v)) return `${v.length} lien(s)`;
  if (field === "objectIds" && Array.isArray(v)) return `${v.length} donnée(s)`;
  if (field === "moduleId" || field === "auditStepId") return names?.(String(v)) ?? "modifié";
  const s = String(v);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
}

/** Phrase lisible pour une modification de champ. */
export function describeChange(c: { field: string; before: unknown; after: unknown }, names?: (id: string) => string | undefined): string {
  const label = FIELD_LABELS[c.field] ?? c.field;
  if (c.field === "deletedAt") return c.after ? "a mis l'idée à la corbeille" : "a restauré l'idée";
  if (LONG_TEXT.has(c.field)) return c.before ? `a modifié « ${label} »` : `a complété « ${label} »`;
  return `${label} : ${show(c.field, c.before, names)} → ${show(c.field, c.after, names)}`;
}
