/**
 * Export complet pour Claude (V2, lot 7) : un lot de fonctionnalités prêt à développer,
 * avec tout le contexte nécessaire. Chaque rubrique porte son niveau de certitude.
 */
import { DEPENDENCY_LABELS, developmentOrder } from "./dependencies";
import { CERTAINTY_LABELS, FEATURE_STATUS_LABELS, SPEC_LABELS, certaintyOf, openPoints, type CertaintyKey } from "./features";
import type { AuditStep, BusinessObject, Dependency, Feature, Idea, Module, ProjectContext, Screen, Template } from "./schemas";
import { SPEC_FIELDS } from "./schemas";
import { IDEA_STATUS_LABELS, TEMPLATE_KIND_LABELS } from "./workflows";

export interface FeatureExportData {
  features: Feature[];
  ideas: Idea[];
  modules: Module[];
  objects: BusinessObject[];
  screens: Screen[];
  templates: Template[];
  dependencies: Dependency[];
  context: ProjectContext | null;
  auditSteps?: AuditStep[];
}

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const inline = (s: string) => s.replace(/\r?\n+/g, " ").replace(/\|/g, "\\|").trim();
const quote = (s: string) => s.trim().split(/\r?\n/).map((l) => `> ${l}`).join("\n");
const tag = (f: Feature, k: CertaintyKey) => `[${CERTAINTY_LABELS[certaintyOf(f, k)].toUpperCase()}]`;

export function buildFeatureExport(d: FeatureExportData, featureIds: string[], generatedAt: number): string {
  const live = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);
  const selected = developmentOrder(live(d.features).filter((f) => featureIds.includes(f.id)), d.dependencies);
  const mod = (id: string | null) => d.modules.find((m) => m.id === id);
  const obj = (id: string) => d.objects.find((o) => o.id === id);
  const feat = (id: string) => d.features.find((f) => f.id === id);
  const out: string[] = [];

  out.push("# Audit Lab — lot de fonctionnalités à développer");
  out.push(`Export généré le ${dateFmt.format(generatedAt)} — ${selected.length} fonctionnalité(s).`, "");
  out.push("## Consignes pour le développement");
  out.push("- Développer les fonctionnalités **dans l'ordre indiqué** (les prérequis d'abord).");
  out.push("- Chaque rubrique est marquée **[VALIDÉ]**, **[HYPOTHÈSE]** (à confirmer avant de coder) ou **[À ARBITRER]** (ne pas trancher : poser la question).");
  out.push("- Respecter la règle de **source unique** des données ci-dessous : ne jamais créer ni modifier une donnée hors de son module source.");
  out.push("- Réutiliser les gabarits d'écran existants ; ne pas créer de nouvelle mise en page sans décision de l'équipe.");
  out.push("- Une fonctionnalité n'est terminée que lorsque tous ses critères d'acceptation sont vérifiés.");

  const c = d.context;
  if (c && (c.vision.trim() || c.constraints.length || c.decisions.length)) {
    out.push("", "## Contexte du projet");
    if (c.vision.trim()) out.push("", quote(c.vision));
    if (c.constraints.length) { out.push("", "### Contraintes d'architecture connues"); for (const x of c.constraints) out.push(`- ${inline(x)}`); }
    if (c.decisions.length) { out.push("", "### Décisions déjà prises"); for (const x of c.decisions) out.push(`- ${inline(x)}`); }
  }

  const usedObjects = [...new Set(selected.flatMap((f) => f.objectIds))].map(obj).filter((o): o is BusinessObject => o !== undefined);
  if (usedObjects.length) {
    out.push("", "## Données concernées et règle de source unique", "", "| Donnée | Source unique | Lue par |", "|---|---|---|");
    for (const o of usedObjects) out.push(`| ${inline(o.name)} | ${inline(mod(o.sourceModuleId)?.name ?? "?")} | ${o.userModuleIds.map((u) => inline(mod(u)?.name ?? "?")).join(", ") || "—"} |`);
  }

  out.push("", "## Ordre de développement conseillé");
  selected.forEach((f, k) => out.push(`${k + 1}. ${f.ref} — ${inline(f.title)} (${FEATURE_STATUS_LABELS[f.status]})`));

  for (const f of selected) {
    out.push("", `## ${f.ref} — ${inline(f.title)}`);
    const m = mod(f.primaryModuleId);
    const others = f.moduleIds.map((x) => mod(x)?.name).filter(Boolean);
    const screen = d.screens.find((s) => s.id === f.screenId);
    const tpl = screen ? d.templates.find((t) => t.id === screen.templateId) : undefined;
    out.push(`Statut : ${FEATURE_STATUS_LABELS[f.status]} · Module : ${m ? inline(m.name) : "à définir"}${others.length ? ` · Impacte aussi : ${others.join(", ")}` : ""}`);
    const step = (d.auditSteps ?? []).find((x) => x.id === f.auditStepId && x.deletedAt === null);
    if (step) out.push(`Étape du processus d'audit : ${inline(step.name)}`);
    if (screen) out.push(`Écran : ${inline(screen.name)}${tpl ? ` (gabarit « ${inline(tpl.name)} », ${TEMPLATE_KIND_LABELS[tpl.kind]})` : ""}${screen.note ? ` — ${inline(screen.note)}` : ""}`);
    if (f.description.trim()) out.push("", quote(f.description));

    const origins = f.ideaIds.map((id) => d.ideas.find((i) => i.id === id)).filter((i): i is Idea => i !== undefined);
    if (origins.length) {
      out.push("", "### Besoins d'origine");
      for (const i of origins) {
        out.push(`- **${i.ref} — ${inline(i.title)}** (${IDEA_STATUS_LABELS[i.status]})`);
        if (i.problem.trim()) out.push(`  - Problème aujourd'hui : ${inline(i.problem)}`);
        if (i.desiredBehavior.trim()) out.push(`  - Souhait : ${inline(i.desiredBehavior)}`);
        if (i.expectedBenefit.trim()) out.push(`  - Bénéfice : ${inline(i.expectedBenefit)}`);
      }
    }

    out.push("", "### Spécification");
    for (const k of SPEC_FIELDS) {
      const v = f.spec[k];
      out.push("", `**${SPEC_LABELS[k].label}** ${tag(f, k)}`, v.trim() ? quote(v) : "> (non renseigné)");
    }
    const data = f.objectIds.map(obj).filter((o): o is BusinessObject => o !== undefined);
    out.push("", `**Données nécessaires** ${tag(f, "objectIds")}`);
    out.push(data.length ? data.map((o) => `- ${inline(o.name)} — source : ${inline(mod(o.sourceModuleId)?.name ?? "?")}${o.sourceModuleId === f.primaryModuleId ? " (créée ici)" : " (lecture seule)"}`).join("\n") : "- (aucune)");

    out.push("", `**Critères d'acceptation** ${tag(f, "acceptanceCriteria")}`);
    out.push(f.acceptanceCriteria.length ? f.acceptanceCriteria.map((a) => `- [ ] ${inline(a)}`).join("\n") : "- (aucun — à définir avant de développer)");

    const deps = live(d.dependencies).filter((x) => x.fromFeatureId === f.id || x.toFeatureId === f.id);
    if (deps.length) {
      out.push("", "### Dépendances");
      for (const x of deps) {
        const out_ = x.fromFeatureId === f.id;
        const other = feat(out_ ? x.toFeatureId : x.fromFeatureId);
        const label = out_ ? DEPENDENCY_LABELS[x.type].label : x.type === "requires" ? "Nécessaire à" : x.type === "sharesData" ? "Partage des données avec" : "Impactée par";
        out.push(`- ${label} ${other ? `${other.ref} — ${inline(other.title)} (${FEATURE_STATUS_LABELS[other.status]})` : "fonctionnalité supprimée"}`);
      }
    }
    const open = openPoints(f);
    if (open.length) {
      out.push("", "### Points à arbitrer avant de développer");
      for (const k of open) out.push(`- ${k === "objectIds" ? "Données nécessaires" : k === "acceptanceCriteria" ? "Critères d'acceptation" : SPEC_LABELS[k].label}`);
    }
  }
  return out.join("\n") + "\n";
}
