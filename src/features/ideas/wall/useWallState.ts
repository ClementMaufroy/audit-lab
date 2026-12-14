import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { EMPTY_FILTERS, SORT_KEYS, type IdeaFilters, type SortDir, type SortKey } from "../../../domain/ideaFilters";
import { IDEA_STATUSES, PRIORITIES, type IdeaStatus, type Priority } from "../../../domain/schemas";

export type WallView = "galerie" | "kanban" | "tableau";
const VIEWS: WallView[] = ["galerie", "kanban", "tableau"];
const VIEW_KEY = "audit-lab:vue";

function storedView(): WallView {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    if (v && (VIEWS as string[]).includes(v)) return v as WallView;
  } catch {
    /* ignoré */
  }
  return "galerie";
}

/** L'état du mur vit dans l'adresse : il survit au rechargement et peut être partagé. */
export function useWallState() {
  const [params, setParams] = useSearchParams();

  const state = useMemo(() => {
    const p = (k: string) => params.get(k) ?? "";
    const view = (VIEWS as string[]).includes(p("vue")) ? (p("vue") as WallView) : storedView();
    const status = (IDEA_STATUSES as readonly string[]).includes(p("statut")) ? (p("statut") as IdeaStatus) : "";
    const prio = p("priorite");
    const priority = prio === "none" || (PRIORITIES as readonly string[]).includes(prio) ? (prio as Priority | "none") : "";
    const filters: IdeaFilters = { q: p("q"), status, priority, author: p("auteur"), tag: p("mot"), decision: p("arbitrage") === "1", module: p("module"), step: p("etape") };
    const sortKey: SortKey = (SORT_KEYS as readonly string[]).includes(p("tri")) ? (p("tri") as SortKey) : "created";
    const sortDir: SortDir = p("sens") === "asc" ? "asc" : "desc";
    return { view, filters, sortKey, sortDir, trash: p("corbeille") === "1", creating: p("nouvelle") === "1" };
  }, [params]);

  const patch = useCallback(
    (changes: Record<string, string | null>) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v === null || v === "") next.delete(k);
          else next.set(k, v);
        }
        return next;
      }, { replace: true });
    },
    [setParams]
  );

  const setView = (v: WallView) => {
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* ignoré */
    }
    patch({ vue: v });
  };
  const setFilters = (f: Partial<IdeaFilters>) =>
    patch({
      ...("q" in f ? { q: f.q ?? "" } : {}),
      ...("status" in f ? { statut: f.status ?? "" } : {}),
      ...("priority" in f ? { priorite: f.priority ?? "" } : {}),
      ...("author" in f ? { auteur: f.author ?? "" } : {}),
      ...("tag" in f ? { mot: f.tag ?? "" } : {}),
      ...("decision" in f ? { arbitrage: f.decision ? "1" : "" } : {}),
      ...("module" in f ? { module: f.module ?? "" } : {}),
      ...("step" in f ? { etape: f.step ?? "" } : {})
    });
  const resetFilters = () => patch({ q: "", statut: "", priorite: "", auteur: "", mot: "", arbitrage: "", module: "", etape: "" });
  const setSort = (key: SortKey) =>
    patch({ tri: key, sens: state.sortKey === key && state.sortDir === "asc" ? "desc" : "asc" });

  return {
    ...state,
    emptyFilters: EMPTY_FILTERS,
    setView,
    setFilters,
    resetFilters,
    setSort,
    setTrash: (on: boolean) => patch({ corbeille: on ? "1" : "" }),
    openNew: () => patch({ nouvelle: "1" }),
    closeNew: () => patch({ nouvelle: "" })
  };
}
