import { CERTAINTY_LABELS, FEATURE_STATUS_LABELS, SPEC_LABELS } from "../../domain/features";
import type { Certainty, FeatureStatus, IdeaStatus, Priority, SpecField } from "../../domain/schemas";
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
  objectIds: "Données",
  acceptanceCriteria: "Critères d'acceptation",
  ideaIds: "Idées d'origine",
  primaryModuleId: "Module principal",
  moduleIds: "Autres modules",
  screenId: "Écran",
  validatedBy: "Validée par",
  deletedAt: "Corbeille"
};

const LONG_TEXT = new Set(["description", "problem", "desiredBehavior", "expectedBenefit"]);

function labelOf(field: string): string {
  if (field.startsWith("spec.")) return SPEC_LABELS[field.slice(5) as SpecField]?.label ?? field;
  if (field.startsWith("certainty.")) {
    const k = field.slice(10);
    return `Niveau de certitude de « ${SPEC_LABELS[k as SpecField]?.label ?? FIELD_LABELS[k] ?? k} »`;
  }
  return FIELD_LABELS[field] ?? field;
}

function show(field: string, v: unknown, names?: (id: string) => string | undefined, kind: "idea" | "feature" = "idea"): string {
  if (v === null || v === undefined || v === "") return "vide";
  if (field === "status") return kind === "feature" ? FEATURE_STATUS_LABELS[v as FeatureStatus] ?? String(v) : IDEA_STATUS_LABELS[v as IdeaStatus] ?? String(v);
  if (field.startsWith("certainty.")) return CERTAINTY_LABELS[v as Certainty] ?? String(v);
  if (field === "acceptanceCriteria" && Array.isArray(v)) return `${v.length} critère(s)`;
  if ((field === "ideaIds" || field === "moduleIds") && Array.isArray(v)) return `${v.length} élément(s)`;
  if (field === "priority") return PRIORITY_LABELS[v as Priority] ?? String(v);
  if (field === "needsDecision") return v ? "oui" : "non";
  if (field === "tags" && Array.isArray(v)) return v.length ? v.map((t) => `#${t}`).join(", ") : "aucun";
  if (field === "links" && Array.isArray(v)) return `${v.length} lien(s)`;
  if (field === "objectIds" && Array.isArray(v)) return `${v.length} donnée(s)`;
  if (field === "moduleId" || field === "auditStepId" || field === "primaryModuleId" || field === "screenId") return names?.(String(v)) ?? "modifié";
  const s = String(v);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
}

/** Phrase lisible pour une modification de champ. */
export function describeChange(
  c: { field: string; before: unknown; after: unknown },
  names?: (id: string) => string | undefined,
  kind: "idea" | "feature" = "idea"
): string {
  const label = labelOf(c.field);
  const what = kind === "idea" ? "l'idée" : "la fonctionnalité";
  if (c.field === "deletedAt") return c.after ? `a mis ${what} à la corbeille` : `a restauré ${what}`;
  if (LONG_TEXT.has(c.field) || c.field.startsWith("spec.")) return c.before ? `a modifié « ${label} »` : `a complété « ${label} »`;
  return `${label} : ${show(c.field, c.before, names, kind)} → ${show(c.field, c.after, names, kind)}`;
}
