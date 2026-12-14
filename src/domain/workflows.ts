/**
 * Cycles de vie et libellés. Ces règles sont FIXES par conception (décision D14) :
 * les tableaux de bord, le Kanban et l'export en dépendent.
 */
import type { IdeaStatus, Priority, TemplateKind } from "./schemas";

export const IDEA_STATUS_LABELS: Record<IdeaStatus, string> = {
  new: "Nouvelle",
  clarify: "À clarifier",
  validated: "Besoin validé",
  transformed: "Transformée",
  waiting: "En attente",
  rejected: "Écartée"
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  must: "Indispensable",
  should: "Important",
  could: "Souhaitable",
  wont: "Exclu (cette version)"
};

export const TEMPLATE_KIND_LABELS: Record<TemplateKind, string> = {
  page: "Page simple",
  list: "Liste",
  sheet: "Fiche",
  frame: "Cadre à onglets",
  dashboard: "Tableau de bord",
  form: "Formulaire"
};

/**
 * « Transformée » est réservé à l'action « Transformer en fonctionnalités » (V2) :
 * on ne peut ni y entrer ni en sortir par un simple changement de statut.
 */
export function canChangeIdeaStatusManually(from: IdeaStatus, to: IdeaStatus): { ok: true } | { ok: false; reason: string } {
  if (from === to) return { ok: false, reason: "Le statut est déjà celui-ci." };
  if (to === "transformed") {
    return { ok: false, reason: "« Transformée » n'est accessible que par le bouton « Transformer en fonctionnalités » de la fiche de l'idée (au statut « Besoin validé »)." };
  }
  if (from === "transformed") {
    return { ok: false, reason: "Une idée transformée ne change plus de statut : ses fonctionnalités portent la suite." };
  }
  return { ok: true };
}

/** Une idée est « mûre » quand son besoin est validé ou transformé. */
export function isMature(status: IdeaStatus): boolean {
  return status === "validated" || status === "transformed";
}

/** Maturité globale : idées mûres / idées non écartées, en pourcentage entier. */
export function maturityPercent(statuses: IdeaStatus[]): number {
  const considered = statuses.filter((s) => s !== "rejected");
  if (considered.length === 0) return 0;
  return Math.round((considered.filter(isMature).length / considered.length) * 100);
}
