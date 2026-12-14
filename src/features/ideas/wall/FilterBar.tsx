import { Search } from "lucide-react";
import { useMemo } from "react";
import { useAppData } from "../../../app/data";
import { tagCounts } from "../../../domain/integrity";
import type { IdeaFilters } from "../../../domain/ideaFilters";
import { IDEA_STATUSES, PRIORITIES, type IdeaStatus, type Priority } from "../../../domain/schemas";
import { IDEA_STATUS_LABELS, PRIORITY_LABELS } from "../../../domain/workflows";
import { fieldClass } from "../../../ui/primitives";

const selectClass = `${fieldClass} h-10`;

export function FilterBar({
  filters, onChange, onReset, showReset, hideStatus
}: {
  filters: IdeaFilters;
  onChange: (f: Partial<IdeaFilters>) => void;
  onReset: () => void;
  showReset: boolean;
  hideStatus: boolean;
}) {
  const { ideas, members, modules, auditSteps } = useAppData();
  const tags = useMemo(() => tagCounts(ideas), [ideas]);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative flex-[1_1_260px]">
        <Search size={16} aria-hidden="true" className="absolute top-3 left-3 text-muted" />
        <input
          type="search"
          aria-label="Rechercher une idée"
          placeholder="Rechercher un titre, un mot-clé, une référence…"
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
          className={`${fieldClass} h-10 w-full pl-9`}
        />
      </div>
      {modules.length > 0 && (
        <select aria-label="Filtrer par module" value={filters.module} onChange={(e) => onChange({ module: e.target.value })} className={selectClass}>
          <option value="">Tous les modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          <option value="none">Non classées</option>
        </select>
      )}
      {auditSteps.length > 0 && (
        <select aria-label="Filtrer par étape d'audit" value={filters.step} onChange={(e) => onChange({ step: e.target.value })} className={selectClass}>
          <option value="">Toutes les étapes d'audit</option>
          {auditSteps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          <option value="none">Sans étape</option>
        </select>
      )}
      {!hideStatus && (
        <select aria-label="Filtrer par statut" value={filters.status} onChange={(e) => onChange({ status: e.target.value as IdeaStatus | "" })} className={selectClass}>
          <option value="">Tous les statuts</option>
          {IDEA_STATUSES.map((s) => <option key={s} value={s}>{IDEA_STATUS_LABELS[s]}</option>)}
        </select>
      )}
      <select aria-label="Filtrer par priorité" value={filters.priority} onChange={(e) => onChange({ priority: e.target.value as Priority | "none" | "" })} className={selectClass}>
        <option value="">Toutes priorités</option>
        {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
        <option value="none">Priorité à définir</option>
      </select>
      <select aria-label="Filtrer par auteur" value={filters.author} onChange={(e) => onChange({ author: e.target.value })} className={selectClass}>
        <option value="">Tous les auteurs</option>
        {members.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
      </select>
      {tags.length > 0 && (
        <select aria-label="Filtrer par mot-clé" value={filters.tag} onChange={(e) => onChange({ tag: e.target.value })} className={selectClass}>
          <option value="">Tous les mots-clés</option>
          {tags.map((t) => <option key={t.tag} value={t.tag}>#{t.tag} ({t.count})</option>)}
        </select>
      )}
      <label className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-medium">
        <input type="checkbox" checked={filters.decision} onChange={(e) => onChange({ decision: e.target.checked })} className="h-4 w-4 accent-[var(--al-accent)]" />
        Arbitrage requis
      </label>
      {showReset && (
        <button onClick={onReset} className="h-10 rounded-[10px] px-3 font-medium text-link">Réinitialiser</button>
      )}
    </div>
  );
}
