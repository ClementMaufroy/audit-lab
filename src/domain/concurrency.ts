/**
 * Édition à plusieurs : détecte qu'une rubrique a été modifiée par quelqu'un d'autre
 * pendant qu'on la saisissait (contrôle optimiste, lot 5 bis).
 *
 * - base    : valeur au moment où l'on a commencé à modifier
 * - current : valeur actuelle, reçue en temps réel
 * - mine    : ce que l'on s'apprête à enregistrer
 */
export type EditVerdict = "safe" | "identical" | "conflict";

export function detectEditConflict(base: string, current: string, mine: string): EditVerdict {
  const n = (s: string) => s.trim();
  if (n(current) === n(base)) return "safe";
  if (n(current) === n(mine)) return "identical";
  return "conflict";
}
