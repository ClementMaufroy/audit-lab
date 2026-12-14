import { Flag, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { subscribeRecentActivity } from "../../data/activity";
import { dashboardStats } from "../../domain/dashboard";
import { isSpecified } from "../../domain/features";
import type { Activity } from "../../domain/schemas";
import { IDEA_STATUS_LABELS } from "../../domain/workflows";
import { StatusBadge } from "../../ui/badges";
import { formatRelative } from "../../ui/format";
import { Avatar, Button, Card, PageHeader } from "../../ui/primitives";

const STATUS_BAR: Record<string, string> = {
  new: "#6366F1", clarify: "#F59E0B", validated: "#10B981", transformed: "#8B5CF6", waiting: "#94A3B8", rejected: "#EF4444"
};

export function DashboardPage() {
  const { member } = useSession();
  const navigate = useNavigate();
  const { ideas, modules, features, memberById, moduleById } = useAppData();
  const [activity, setActivity] = useState<Activity[]>([]);
  const [now] = useState(() => Date.now());
  useEffect(() => subscribeRecentActivity(8, setActivity), []);

  const s = useMemo(() => dashboardStats(ideas, modules, now), [ideas, modules, now]);
  const liveFeatures = features.filter((f) => f.deletedAt === null);
  const specifiedCount = liveFeatures.filter((f) => isSpecified(f.status)).length;
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const maxModule = Math.max(1, ...s.byModule.map((m) => m.count));

  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader
        title={`Bonjour ${member.displayName}`}
        subtitle="Voici où en est la conception de votre futur logiciel d'audit."
        actions={
          <Button variant="primary" className="h-[52px] px-6 text-base shadow-lg" onClick={() => navigate("/idees?nouvelle=1")}>
            <Plus size={20} aria-hidden="true" /> Proposer une idée
          </Button>
        }
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3.5">
        <Kpi label="Idées proposées" value={String(s.total)} hint={`dont ${s.thisWeek} cette semaine`} />
        <Kpi label="Besoins validés" value={String(s.validated)} hint={`dont ${s.transformed} transformé(s)`} />
        <Kpi label="Fonctionnalités spécifiées" value={String(specifiedCount)} hint={`sur ${liveFeatures.length} fonctionnalité(s)`} />
        <Card className="px-5 py-[18px]">
          <div className="text-[13px] font-medium text-muted">Maturité du projet</div>
          <div className="mt-1 text-[34px] font-bold tracking-tight">{s.maturity} %</div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={s.maturity} aria-valuemin={0} aria-valuemax={100} aria-label="Maturité du projet">
            <div className="h-full rounded-full bg-accent" style={{ width: `${s.maturity}%` }} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-3.5">
        <Card>
          <h2 className="mt-0 mb-3.5 text-[15px] font-semibold">Maturation des idées</h2>
          <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            {s.byStatus.filter((x) => x.count > 0).map((x) => (
              <div key={x.status} style={{ flex: `${x.count} 1 0`, background: STATUS_BAR[x.status] }} />
            ))}
          </div>
          <ul className="m-0 mt-3.5 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
            {s.byStatus.map((x) => (
              <li key={x.status} className="flex items-center gap-1.5 text-[13px]">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: STATUS_BAR[x.status] }} />
                <span className="text-muted">{IDEA_STATUS_LABELS[x.status]}</span>
                <span className="font-semibold">{x.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mt-0 mb-3.5 text-[15px] font-semibold">Idées par module</h2>
          {s.byModule.length === 0 && <p className="m-0 text-[13px] text-muted">Les modules se définissent dans <Link to="/parametres" className="font-semibold text-link">Paramètres</Link>.</p>}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {s.byModule.map((x) => {
              const m = moduleById(x.moduleId);
              return (
                <li key={x.moduleId ?? "none"} className="grid grid-cols-[minmax(0,190px)_minmax(0,1fr)_24px] items-center gap-2.5 text-[13px]">
                  <span className="flex items-center gap-2 truncate">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: m?.color ?? "#A1A1AA" }} />
                    {m?.name ?? "Non classées"}
                  </span>
                  <span className="h-2 rounded-full bg-surface-2" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${(x.count / maxModule) * 100}%`, background: m?.color ?? "#A1A1AA" }} />
                  </span>
                  <span className="text-right font-semibold">{x.count}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-3.5">
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="m-0 text-[15px] font-semibold">À arbitrer</h2>
            <span className="rounded-full bg-warn-bg px-2 text-xs font-bold text-warn-ink">{s.toArbitrate.length}</span>
          </div>
          <div className="flex flex-col gap-2">
            {s.toArbitrate.map((id) => byId.get(id)).filter((i) => i !== undefined).map((i) => (
              <Link key={i.id} to={`/idees/${i.id}`} className="flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-ink no-underline dark:border-amber-900 dark:bg-amber-950/30">
                <span className="flex items-center gap-1.5 font-semibold"><Flag size={13} aria-hidden="true" className="text-warn-ink" />{i.title}</span>
                <span className="text-[13px] text-muted">{i.decisionQuestion}</span>
                <span className="text-xs text-muted">{i.ref} · {memberById(i.createdBy)?.displayName ?? "—"}</span>
              </Link>
            ))}
            {s.toArbitrate.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun arbitrage en attente.</p>}
          </div>
        </Card>
        <Card>
          <h2 className="mt-0 mb-3 text-[15px] font-semibold">Dernières contributions</h2>
          {s.latest.map((id) => byId.get(id)).filter((i) => i !== undefined).map((i) => (
            <Link key={i.id} to={`/idees/${i.id}`} className="flex items-center gap-3 border-b border-line px-1.5 py-2.5 text-ink no-underline last:border-0">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: moduleById(i.moduleId)?.color ?? "#A1A1AA" }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{i.title}</span>
                <span className="block text-xs text-muted">{memberById(i.createdBy)?.displayName ?? "—"} · {formatRelative(i.createdAt)}</span>
              </span>
              <StatusBadge status={i.status} />
            </Link>
          ))}
          {s.latest.length === 0 && <p className="m-0 text-[13px] text-muted">Aucune idée pour l'instant.</p>}
        </Card>
        <Card>
          <h2 className="mt-0 mb-3 text-[15px] font-semibold">Activité de l'équipe</h2>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
            {activity.map((a) => {
              const who = memberById(a.actorId);
              const target = a.entityType === "idea" && byId.has(a.entityId)
                ? <Link to={`/idees/${a.entityId}`} className="font-medium text-link">{a.entityLabel}</Link>
                : a.entityType === "feature"
                  ? <Link to={`/fonctionnalites/${a.entityId}`} className="font-medium text-link">{a.entityLabel}</Link>
                  : <span className="font-medium">{a.entityLabel}</span>;
              return (
                <li key={a.id} className="flex gap-2.5">
                  <Avatar name={who?.displayName ?? "?"} color={who?.color ?? "#71717A"} />
                  <div className="min-w-0 text-[13px]">
                    <div><span className="font-semibold">{who?.displayName ?? "Un membre"}</span> <span className="text-muted">{a.verb}</span> {target}</div>
                    <div className="text-xs text-muted">{formatRelative(a.at)}</div>
                  </div>
                </li>
              );
            })}
            {activity.length === 0 && <li className="text-[13px] text-muted">Pas encore d'activité.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card className="px-5 py-[18px]">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="mt-1 text-[34px] font-bold tracking-tight">{value}</div>
      <div className="text-xs text-muted">{hint}</div>
    </Card>
  );
}
