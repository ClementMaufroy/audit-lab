/**
 * Arborescence des écrans du futur logiciel — décision D16.
 */
import type { Screen } from "./schemas";

type ScreenNode = Pick<Screen, "id" | "name" | "parentId" | "order" | "deletedAt">;

export interface FlatTreeItem<T> {
  screen: T;
  depth: number;
}

/** Aplatit l'arborescence dans l'ordre d'affichage (parent puis enfants, triés par `order`). */
export function flattenTree<T extends ScreenNode>(screens: T[]): FlatTreeItem<T>[] {
  const live = screens.filter((s) => s.deletedAt === null);
  const ids = new Set(live.map((s) => s.id));
  const childrenOf = (parentId: string | null) =>
    live
      .filter((s) => (s.parentId && ids.has(s.parentId) ? s.parentId : null) === parentId)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "fr"));
  const out: FlatTreeItem<T>[] = [];
  const visit = (parentId: string | null, depth: number) => {
    for (const s of childrenOf(parentId)) {
      out.push({ screen: s, depth });
      if (depth < 50) visit(s.id, depth + 1);
    }
  };
  visit(null, 0);
  return out;
}

/** Vrai si `candidateId` est un descendant de `ancestorId`. */
export function isDescendant(screens: ScreenNode[], candidateId: string, ancestorId: string): boolean {
  const byId = new Map(screens.map((s) => [s.id, s]));
  let current = byId.get(candidateId);
  for (let guard = 0; current?.parentId && guard < 100; guard++) {
    if (current.parentId === ancestorId) return true;
    current = byId.get(current.parentId);
  }
  return false;
}

/** Un écran ne peut pas devenir son propre parent ni l'enfant d'un de ses descendants. */
export function canSetParent(screens: ScreenNode[], screenId: string, newParentId: string | null): boolean {
  if (newParentId === null) return true;
  if (newParentId === screenId) return false;
  return !isDescendant(screens, newParentId, screenId);
}

/** Chemin lisible : « Connexion › Missions › Mission ». */
export function pathOf(screens: ScreenNode[], screenId: string): string[] {
  const byId = new Map(screens.map((s) => [s.id, s]));
  const path: string[] = [];
  let current = byId.get(screenId);
  for (let guard = 0; current && guard < 100; guard++) {
    path.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}
