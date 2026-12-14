/**
 * Structure du futur logiciel (lot 3) : proposition de départ et outils d'ordre.
 */

/** Abréviation d'un module : initiales des deux premiers mots significatifs, sinon 2 premières lettres. */
export function moduleShort(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
  const initials = words.slice(0, 2).map((w) => w[0] ?? "").join("");
  return (initials.length >= 2 ? initials : name.trim().slice(0, 2)).toUpperCase() || "??";
}
const STOP_WORDS = new Set(["des", "les", "aux", "pour", "avec", "sur", "une"]);

/** Position d'un nouvel élément : après le dernier. */
export function nextOrder(items: { order: number }[]): number {
  return items.reduce((m, i) => Math.max(m, i.order), 0) + 1;
}

/** Trie par `order` puis par nom (stable). */
export function byOrder<T extends { order: number; name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "fr"));
}

/**
 * Échange de position avec le voisin (−1 : monter, +1 : descendre).
 * Renvoie les nouveaux `order` à écrire, ou null si le déplacement est impossible.
 * Les positions sont renumérotées 1..n pour corriger d'éventuels doublons.
 */
export function moveInOrder<T extends { id: string; order: number; name: string }>(items: T[], id: string, dir: -1 | 1): { id: string; order: number }[] | null {
  const list = byOrder(items);
  const k = list.findIndex((x) => x.id === id);
  const j = k + dir;
  if (k < 0 || j < 0 || j >= list.length) return null;
  const a = list[k];
  const b = list[j];
  if (!a || !b) return null;
  list[k] = b;
  list[j] = a;
  return list.map((x, n) => ({ id: x.id, order: n + 1 })).filter((x) => items.find((i) => i.id === x.id)?.order !== x.order);
}

export const MODULE_PALETTE = ["#4F46E5", "#0891B2", "#0D9488", "#16A34A", "#CA8A04", "#EA580C", "#DC2626", "#DB2777", "#7C3AED", "#64748B"];

export function nextColor(current: string): string {
  const k = MODULE_PALETTE.indexOf(current.toUpperCase());
  return MODULE_PALETTE[(k + 1) % MODULE_PALETTE.length] ?? "#4F46E5";
}

// ---------------------------------------------------------------- Proposition de départ (maquette validée)

export interface SeedStructure {
  bands: { key: string; name: string; subtitle: string }[];
  modules: { key: string; name: string; short: string; color: string; band: string; description: string; objectives: string[] }[];
  auditSteps: string[];
  objects: { key: string; name: string; description: string; source: string; users: string[] }[];
}

export const SEED_STRUCTURE: SeedStructure = {
  bands: [
    { key: "amont", name: "Amont", subtitle: "Planifier et préparer" },
    { key: "real", name: "Réalisation", subtitle: "Tester, constater, rapporter" },
    { key: "aval", name: "Aval et transverse", subtitle: "Suivre, piloter, administrer" }
  ],
  modules: [
    { key: "pil", name: "Pilotage des audits", short: "PI", color: "#4F46E5", band: "amont", description: "Construire et suivre le plan d'audit : univers d'audit, priorisation par les risques, calendrier et affectation des équipes.", objectives: ["Bâtir le plan pluriannuel à partir des risques", "Suivre charge, calendrier et réalisation du plan"] },
    { key: "pre", name: "Préparation des missions", short: "PR", color: "#0891B2", band: "amont", description: "Cadrer chaque mission : prise de connaissance, lettre et ordre de mission, périmètre.", objectives: ["Produire l'ordre de mission sans ressaisie", "Capitaliser la prise de connaissance"] },
    { key: "prg", name: "Programmes de travail", short: "PT", color: "#0D9488", band: "amont", description: "Définir les contrôles à réaliser à partir d'une bibliothèque de programmes réutilisables.", objectives: ["Réutiliser les programmes éprouvés", "Relier chaque test à un risque"] },
    { key: "tst", name: "Réalisation des tests", short: "RT", color: "#16A34A", band: "real", description: "Documenter les tests, l'échantillonnage et les pièces justificatives.", objectives: ["Feuilles de test homogènes", "Traçabilité des preuves"] },
    { key: "cst", name: "Constats et recommandations", short: "CR", color: "#CA8A04", band: "real", description: "Formaliser les constats (fait, cause, risque) et les recommandations associées.", objectives: ["Fiche constat structurée", "Recommandations rattachées aux constats"] },
    { key: "rap", name: "Rapports", short: "RA", color: "#EA580C", band: "real", description: "Produire le projet de rapport et le rapport définitif à partir des constats et recommandations validés.", objectives: ["Générer le rapport sans copier-coller", "Gérer les modèles et les versions"] },
    { key: "sui", name: "Suivi des recommandations", short: "SR", color: "#DC2626", band: "aval", description: "Suivre la mise en œuvre des recommandations, les échéances et les relances.", objectives: ["Relancer automatiquement les échéances", "Mesurer le taux de mise en œuvre"] },
    { key: "rep", name: "Reporting", short: "RE", color: "#DB2777", band: "aval", description: "Tableaux de bord pour la direction et le comité d'audit.", objectives: ["Indicateurs d'activité du service", "Synthèses pour le comité d'audit"] },
    { key: "adm", name: "Administration", short: "AD", color: "#64748B", band: "aval", description: "Référentiels, utilisateurs, archivage et paramétrage transverse.", objectives: ["Archivage des dossiers", "Référentiels partagés"] }
  ],
  auditSteps: ["Planification", "Préparation et cadrage", "Ordre de mission", "Programme de travail", "Réalisation des tests", "Constats", "Recommandations", "Rapport", "Archivage", "Suivi des recommandations", "Reporting"],
  objects: [
    { key: "mission", name: "Mission", description: "Une mission d'audit : périmètre, équipe, calendrier.", source: "pil", users: ["pre", "prg", "tst", "rap", "rep"] },
    { key: "entite", name: "Entité auditée", description: "Direction, service ou processus audité, avec ses responsables.", source: "adm", users: ["pil", "pre", "sui", "rep"] },
    { key: "risque", name: "Risque", description: "Risque de l'univers d'audit, avec sa cotation.", source: "pil", users: ["prg"] },
    { key: "programme", name: "Programme de travail", description: "Liste des contrôles prévus pour une mission.", source: "prg", users: ["tst"] },
    { key: "test", name: "Test", description: "Contrôle réalisé, échantillon et pièces justificatives.", source: "tst", users: ["cst"] },
    { key: "constat", name: "Constat", description: "Fait, cause, risque et criticité.", source: "cst", users: ["rap"] },
    { key: "reco", name: "Recommandation", description: "Action attendue, responsable et échéance.", source: "cst", users: ["rap", "sui", "rep"] },
    { key: "rapport", name: "Rapport", description: "Projet de rapport et rapport définitif.", source: "rap", users: ["adm"] },
    { key: "plan-action", name: "Plan d'action", description: "Réponse de l'audité et avancement de la mise en œuvre.", source: "sui", users: ["rep"] },
    { key: "plan-annuel", name: "Plan annuel", description: "Missions retenues pour une année, avec leur calendrier.", source: "pil", users: ["pre", "rep"] }
  ]
};

// ---------------------------------------------------------------- Proposition de départ des écrans (lot 4)

export interface SeedScreens {
  templates: { key: string; name: string; kind: "page" | "list" | "sheet" | "frame" | "dashboard" | "form"; description: string }[];
  screens: { key: string; name: string; parent: string | null; template: string; module: string | null; objects: string[]; note: string }[];
}

/** `module` et `objects` désignent les modules et objets métier par leur NOM (reliés à l'existant au chargement). */
export const SEED_SCREENS: SeedScreens = {
  templates: [
    { key: "page", name: "Page d'accès", kind: "page", description: "Écran simple et centré : connexion, message d'accueil." },
    { key: "list", name: "Liste groupée", kind: "list", description: "Liste avec groupes dépliables (ex. par année, puis par statut), recherche et filtres." },
    { key: "sheet", name: "Fiche", kind: "sheet", description: "Détail d'un élément : en-tête, sections, commentaires, historique." },
    { key: "frame", name: "Cadre de mission", kind: "frame", description: "En-tête de la mission et onglets ; chaque onglet affiche un écran enfant." },
    { key: "dash", name: "Tableau de bord", kind: "dashboard", description: "Indicateurs, graphiques et listes de synthèse." },
    { key: "form", name: "Formulaire", kind: "form", description: "Saisie ou paramétrage en champs regroupés." }
  ],
  screens: [
    { key: "login", name: "Connexion", parent: null, template: "page", module: null, objects: [], note: "Connexion une seule fois par poste." },
    { key: "missions", name: "Missions", parent: "login", template: "list", module: "Pilotage des audits", objects: ["Plan annuel", "Mission"], note: "Groupes : par année du plan annuel (année en cours dépliée, les autres repliées), puis À réaliser / En cours / Terminées." },
    { key: "mission", name: "Mission", parent: "missions", template: "frame", module: null, objects: ["Mission", "Entité auditée"], note: "Onglets dans l'ordre du cycle d'audit ; l'en-tête rappelle l'entité auditée, l'équipe et les dates." },
    { key: "prep", name: "Préparation", parent: "mission", template: "sheet", module: "Préparation des missions", objects: ["Mission", "Entité auditée"], note: "" },
    { key: "prog", name: "Programme de travail", parent: "mission", template: "list", module: "Programmes de travail", objects: ["Programme de travail", "Risque"], note: "" },
    { key: "tests", name: "Tests", parent: "mission", template: "list", module: "Réalisation des tests", objects: ["Test"], note: "Groupés par contrôle du programme." },
    { key: "constats", name: "Constats et recommandations", parent: "mission", template: "list", module: "Constats et recommandations", objects: ["Constat", "Recommandation"], note: "" },
    { key: "rapport", name: "Rapport", parent: "mission", template: "sheet", module: "Rapports", objects: ["Rapport", "Constat", "Recommandation"], note: "" },
    { key: "suivi", name: "Suivi", parent: "mission", template: "list", module: "Suivi des recommandations", objects: ["Recommandation", "Plan d'action"], note: "" },
    { key: "dashboard", name: "Tableau de bord", parent: "login", template: "dash", module: "Reporting", objects: ["Plan annuel", "Recommandation", "Plan d'action"], note: "Pour le comité d'audit." },
    { key: "settings", name: "Paramètres", parent: "login", template: "form", module: "Administration", objects: ["Entité auditée"], note: "" }
  ]
};
