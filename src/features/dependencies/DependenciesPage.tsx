import { AlertTriangle } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppData } from "../../app/data";
import { DEPENDENCY_LABELS, blockersOf, dependencyLevels, developmentOrder } from "../../domain/dependencies";
import { FEATURE_STATUS_LABELS } from "../../domain/features";
import type { DependencyType, Feature } from "../../domain/schemas";
import { FEATURE_STATUS_COLORS, FeatureStatusBadge } from "../../ui/badges";
import { Card, PageHeader } from "../../ui/primitives";

const NODE_W = 230;
const NODE_H = 58;
const COL_GAP = 90;
const ROW_GAP = 22;
const PAD = 20;

const EDGE_STYLE: Record<DependencyType, { color: string; dash?: string }> = {
  requires: { color: "#6366F1" },
  sharesData: { color: "#0EA5E9", dash: "6 5" },
  impacts: { color: "#F97316", dash: "2 5" }
};

export function DependenciesPage() {
  const { ready, features, dependencies, moduleById } = useAppData();
  const navigate = useNavigate();
  const [showIsolated, setShowIsolated] = useState(false);
  const live = features.filter((f) => f.deletedAt === null);
  const linked = new Set(dependencies.flatMap((d) => [d.fromFeatureId, d.toFeatureId]));
  const nodes = live.filter((f) => showIsolated || linked.has(f.id));

  const layout = useMemo(() => {
    const levels = dependencyLevels(nodes, dependencies);
    const cols = new Map<number, Feature[]>();
    for (const f of nodes) {
      const l = levels.get(f.id) ?? 0;
      cols.set(l, [...(cols.get(l) ?? []), f]);
    }
    const pos = new Map<string, { x: number; y: number }>();
    let maxRows = 0;
    for (const [l, fs] of cols) {
      fs.sort((a, b) => a.ref.localeCompare(b.ref)).forEach((f, k) => pos.set(f.id, { x: PAD + l * (NODE_W + COL_GAP), y: PAD + k * (NODE_H + ROW_GAP) }));
      maxRows = Math.max(maxRows, fs.length);
    }
    const nCols = cols.size ? Math.max(...cols.keys()) + 1 : 0;
    return { pos, width: PAD * 2 + nCols * NODE_W + Math.max(0, nCols - 1) * COL_GAP, height: PAD * 2 + maxRows * NODE_H + Math.max(0, maxRows - 1) * ROW_GAP };
  }, [nodes, dependencies]);

  const order = developmentOrder(live.filter((f) => f.status !== "done"), dependencies);

  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader
        title="Dépendances entre fonctionnalités"
        subtitle="Pour éviter de développer dans le mauvais ordre ou des fonctionnalités incompatibles. Les liens se créent depuis la fiche d'une fonctionnalité."
      />

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
          {(Object.keys(EDGE_STYLE) as DependencyType[]).map((t) => (
            <span key={t} className="flex items-center gap-2">
              <svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" stroke={EDGE_STYLE[t].color} strokeWidth="2.5" strokeDasharray={EDGE_STYLE[t].dash} /></svg>
              {DEPENDENCY_LABELS[t].label}
            </span>
          ))}
          <span className="text-muted">Lecture : la flèche part de la fonctionnalité nécessaire vers celle qui en a besoin. Les prérequis sont à gauche.</span>
          <label className="ml-auto flex items-center gap-2">
            <input type="checkbox" checked={showIsolated} onChange={(e) => setShowIsolated(e.target.checked)} className="h-4 w-4 accent-[var(--al-accent)]" />
            Afficher les fonctionnalités sans lien
          </label>
        </div>
        {!ready && <p className="m-0 text-muted">Chargement…</p>}
        {ready && nodes.length === 0 && <p className="m-0 text-[13px] text-muted">Aucune dépendance pour l'instant. Ouvrez une fonctionnalité et ajoutez un lien dans le bloc « Dépendances ».</p>}
        {nodes.length > 0 && (
          <div className="overflow-auto rounded-xl border border-line bg-bg">
            <svg width={layout.width} height={layout.height} role="img" aria-label={`Graphe des dépendances : ${nodes.length} fonctionnalités, ${dependencies.length} liens`}>
              <defs>
                {(Object.keys(EDGE_STYLE) as DependencyType[]).map((t) => (
                  <marker key={t} id={`arrow-${t}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" fill={EDGE_STYLE[t].color} />
                  </marker>
                ))}
              </defs>
              {dependencies.map((d) => {
                // « A nécessite B » : flèche de B (prérequis) vers A.
                const fromId = d.type === "requires" ? d.toFeatureId : d.fromFeatureId;
                const toId = d.type === "requires" ? d.fromFeatureId : d.toFeatureId;
                const a = layout.pos.get(fromId);
                const b = layout.pos.get(toId);
                if (!a || !b) return null;
                const forward = a.x <= b.x;
                const x1 = forward ? a.x + NODE_W : a.x;
                const x2 = forward ? b.x : b.x + NODE_W;
                const y1 = a.y + NODE_H / 2;
                const y2 = b.y + NODE_H / 2;
                const mx = (x1 + x2) / 2 + (a.x === b.x ? 60 : 0);
                const s = EDGE_STYLE[d.type];
                return (
                  <path key={d.id} d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} markerEnd={`url(#arrow-${d.type})`} opacity="0.9" />
                );
              })}
              {nodes.map((f) => {
                const p = layout.pos.get(f.id);
                if (!p) return null;
                const m = moduleById(f.primaryModuleId);
                const go = () => navigate(`/fonctionnalites/${f.id}`);
                return (
                  <g key={f.id} transform={`translate(${p.x},${p.y})`} role="link" tabIndex={0} aria-label={`${f.ref} ${f.title}, ${FEATURE_STATUS_LABELS[f.status]}`}
                    onClick={go} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && go()} className="cursor-pointer focus:outline-none">
                    <rect width={NODE_W} height={NODE_H} rx="12" fill="var(--al-surface)" stroke="var(--al-line)" strokeWidth="1.5" />
                    <rect width="6" height={NODE_H} rx="3" fill={m?.color ?? "#A1A1AA"} />
                    <circle cx={NODE_W - 14} cy="14" r="5" fill={FEATURE_STATUS_COLORS[f.status]} />
                    <text x="16" y="22" fontSize="11" fill="var(--al-muted)" fontFamily="JetBrains Mono, monospace">{f.ref}</text>
                    <text x="16" y="42" fontSize="13" fontWeight="600" fill="var(--al-ink)">{f.title.length > 28 ? `${f.title.slice(0, 27)}…` : f.title}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-2.5">
        <h2 className="m-0 text-base font-semibold">Ordre de développement conseillé</h2>
        <p className="m-0 text-[13px] text-muted">Les fonctionnalités non terminées, prérequis d'abord. Une fonctionnalité bloquée ne peut pas passer « En développement ».</p>
        <ol className="m-0 flex flex-col gap-1.5 pl-6 text-[14px]">
          {order.map((f) => {
            const blockers = blockersOf(f.id, dependencies, features);
            return (
              <li key={f.id}>
                <span className="flex flex-wrap items-center gap-2">
                  <Link to={`/fonctionnalites/${f.id}`} className="font-medium text-link">{f.ref} — {f.title}</Link>
                  <FeatureStatusBadge status={f.status} />
                  {blockers.length > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-warn-ink">
                      <AlertTriangle size={12} aria-hidden="true" /> attend {blockers.map((b) => b.ref).join(", ")}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        {order.length === 0 && <p className="m-0 text-[13px] text-muted">Rien à développer pour l'instant.</p>}
      </Card>
    </div>
  );
}
