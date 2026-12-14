/**
 * Export Markdown pour Claude (décision D17).
 * Document autoportant : contexte, structure, données à source unique, flux, écrans, idées, arbitrages.
 * Chaque idée est marquée [VALIDÉ], [HYPOTHÈSE] ou [À ARBITRER] pour distinguer acquis et pistes.
 */
import { computeFlows } from "./moduleFlows";
import { flattenTree } from "./screenTree";
import type { AuditStep, BusinessObject, Idea, IdeaStatus, MapBand, Module, Screen, Template } from "./schemas";
import { IDEA_STATUS_LABELS, PRIORITY_LABELS, TEMPLATE_KIND_LABELS, isMature } from "./workflows";

export interface ExportData {
  ideas: Idea[];
  modules: Module[];
  bands: MapBand[];
  auditSteps: AuditStep[];
  objects: BusinessObject[];
  templates: Template[];
  screens: Screen[];
  memberName: (uid: string) => string;
}

export interface ExportOptions {
  statuses: IdeaStatus[]; // statuts d'idées inclus
  moduleId: string | ""; // "" = tous ; "none" = non classées
  sections: { structure: boolean; objects: boolean; screens: boolean; ideas: boolean };
  generatedAt: number;
}

export const DEFAULT_EXPORT_STATUSES: IdeaStatus[] = ["new", "clarify", "validated", "transformed", "waiting"];

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function ideaTag(i: Pick<Idea, "status" | "needsDecision">): string {
  if (i.needsDecision) return "[À ARBITRER]";
  return isMature(i.status) ? "[VALIDÉ]" : "[HYPOTHÈSE]";
}

/** Échappe le texte saisi pour qu'il ne casse pas la structure Markdown (titres, tableaux). */
function inline(s: string): string {
  return s.replace(/\r?\n+/g, " ").replace(/\|/g, "\\|").trim();
}
function block(s: string): string {
  return s.trim().split(/\r?\n/).map((l) => `> ${l}`).join("\n");
}

export function buildMarkdownExport(d: ExportData, o: ExportOptions): string {
  const live = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);
  const modules = live(d.modules);
  const objects = live(d.objects);
  const modName = (id: string | null) => modules.find((m) => m.id === id)?.name ?? "Non classée";
  const objName = (id: string) => objects.find((x) => x.id === id)?.name;
  const out: string[] = [];

  out.push(`# Audit Lab — dossier de conception du futur logiciel d'audit`);
  out.push(`Export généré le ${dateFmt.format(o.generatedAt)} depuis Audit Lab.`);
  out.push("");
  out.push("## 1. Contexte");
  out.push(
    "Trois auditeurs internes conçoivent leur propre logiciel de gestion des audits, couvrant tout le cycle : " +
      "planification, préparation et cadrage, ordres de mission, programmes de travail, réalisation des tests, " +
      "constats, recommandations, rapports, archivage, suivi des recommandations, reporting."
  );
  out.push("");
  out.push("Conventions de ce document :");
  out.push("- **[VALIDÉ]** : besoin validé par l'équipe.");
  out.push("- **[HYPOTHÈSE]** : piste en cours de maturation, à confirmer avant tout développement.");
  out.push("- **[À ARBITRER]** : décision attendue de l'équipe ; ne pas trancher à sa place.");
  out.push("- Chaque donnée (objet métier) a **une seule source** : le module où elle est créée et modifiée. Les autres modules la lisent seulement.");

  if (o.sections.structure) {
    out.push("", "## 2. Structure : étapes et modules");
    const bands = [...live(d.bands)].sort((a, b) => a.order - b.order);
    const orphan = modules.filter((m) => !bands.some((b) => b.id === m.bandId));
    const groups = [...bands.map((b) => ({ title: b.name, subtitle: b.subtitle, mods: modules.filter((m) => m.bandId === b.id) })),
      ...(orphan.length ? [{ title: "Sans étape", subtitle: "", mods: orphan }] : [])];
    groups.forEach((g, k) => {
      out.push("", `### Étape ${k + 1} — ${inline(g.title)}${g.subtitle ? ` (${inline(g.subtitle)})` : ""}`);
      for (const m of [...g.mods].sort((a, b) => a.order - b.order)) {
        out.push("", `#### ${inline(m.name)} (${m.short})`);
        if (m.description) out.push(m.description.trim());
        if (m.objectives.length) {
          out.push("", "Objectifs :");
          for (const ob of m.objectives) out.push(`- ${inline(ob)}`);
        }
      }
    });
    const steps = [...live(d.auditSteps)].sort((a, b) => a.order - b.order);
    if (steps.length) out.push("", `Étapes du processus d'audit retenues : ${steps.map((s) => inline(s.name)).join(" → ")}.`);
  }

  if (o.sections.objects) {
    out.push("", "## 3. Objets métier et règle de source unique");
    if (objects.length === 0) out.push("Aucun objet métier défini.");
    else {
      out.push("", "| Objet métier | Source unique (création, modification) | Lu par | Description |", "|---|---|---|---|");
      for (const x of objects) {
        out.push(`| ${inline(x.name)} | ${inline(modName(x.sourceModuleId))} | ${x.userModuleIds.map((u) => inline(modName(u))).join(", ") || "—"} | ${inline(x.description) || "—"} |`);
      }
      out.push("", "Contraintes à respecter impérativement :");
      for (const x of objects) {
        const readers = x.userModuleIds.map(modName);
        out.push(`- « ${inline(x.name)} » n'est créé et modifié que dans « ${inline(modName(x.sourceModuleId))} »${readers.length ? ` ; ${readers.map((r) => `« ${inline(r)} »`).join(", ")} le lisent sans jamais le dupliquer ni le modifier` : ""}.`);
      }
      const flows = computeFlows(objects);
      if (flows.length) {
        out.push("", "### Flux de données entre modules (calculés)");
        for (const f of flows) out.push(`- ${inline(modName(f.fromModuleId))} → ${inline(modName(f.toModuleId))} : ${f.objectIds.map(objName).filter(Boolean).join(", ")}`);
      }
    }
  }

  if (o.sections.screens) {
    out.push("", "## 4. Écrans et navigation");
    const templates = live(d.templates);
    const tree = flattenTree(live(d.screens));
    if (tree.length === 0) out.push("Aucun écran défini.");
    else {
      out.push("Principe : un même écran filtré ou groupé plutôt que plusieurs écrans. Réutiliser les gabarits existants ; ne pas créer de nouvelle mise en page sans décision de l'équipe.", "");
      for (const { screen: s, depth } of tree) {
        const tpl = templates.find((t) => t.id === s.templateId);
        const data = s.objectIds.map(objName).filter(Boolean);
        const details = [tpl ? `gabarit « ${inline(tpl.name)} »` : "sans gabarit", s.moduleId ? `module « ${inline(modName(s.moduleId))} »` : "transverse", ...(data.length ? [`données : ${data.join(", ")}`] : [])];
        out.push(`${"  ".repeat(depth)}- **${inline(s.name)}** — ${details.join(" ; ")}${s.note ? `. ${inline(s.note)}` : ""}`);
      }
      if (templates.length) {
        out.push("", "### Gabarits communs");
        for (const t of templates) out.push(`- **${inline(t.name)}** (${TEMPLATE_KIND_LABELS[t.kind]}) : ${inline(t.description) || "—"}`);
      }
    }
  }

  if (o.sections.ideas) {
    const ideas = live(d.ideas)
      .filter((i) => o.statuses.includes(i.status))
      .filter((i) => o.moduleId === "" || (o.moduleId === "none" ? i.moduleId === null : i.moduleId === o.moduleId))
      .sort((a, b) => a.createdAt - b.createdAt);
    out.push("", "## 5. Besoins exprimés (idées)");
    out.push(`${ideas.length} idée(s) incluse(s) — statuts : ${o.statuses.map((s) => IDEA_STATUS_LABELS[s]).join(", ")}.`);
    const groupIds = [...new Set(ideas.map((i) => i.moduleId))];
    for (const gid of groupIds) {
      out.push("", `### ${inline(modName(gid))}`);
      for (const i of ideas.filter((x) => x.moduleId === gid)) {
        out.push("", `#### ${i.ref} — ${inline(i.title)} ${ideaTag(i)}`);
        const step = live(d.auditSteps).find((s) => s.id === i.auditStepId)?.name;
        out.push(`Statut : ${IDEA_STATUS_LABELS[i.status]} · Priorité : ${i.priority ? PRIORITY_LABELS[i.priority] : "à définir"}${step ? ` · Étape : ${inline(step)}` : ""} · Proposée par ${inline(d.memberName(i.createdBy))}`);
        const parts: [string, string][] = [["Description", i.description], ["Problème rencontré aujourd'hui", i.problem], ["Fonctionnement souhaité", i.desiredBehavior], ["Bénéfice attendu", i.expectedBenefit]];
        for (const [label, value] of parts) if (value.trim()) out.push("", `**${label}**`, block(value));
        const data = i.objectIds.map((id) => objects.find((x) => x.id === id)).filter((x) => x !== undefined);
        if (data.length) out.push("", `**Données concernées** : ${data.map((x) => `${inline(x.name)} (source : ${inline(modName(x.sourceModuleId))})`).join(", ")}`);
        if (i.needsDecision) out.push("", `**Question à arbitrer** : ${inline(i.decisionQuestion)}`);
        if (i.tags.length) out.push("", `Mots-clés : ${i.tags.map(inline).join(", ")}`);
      }
    }
    const open = ideas.filter((i) => i.needsDecision);
    if (open.length) {
      out.push("", "## 6. Points restant à arbitrer");
      for (const i of open) out.push(`- ${i.ref} — ${inline(i.title)} : ${inline(i.decisionQuestion)}`);
    }
  }

  return out.join("\n") + "\n";
}
