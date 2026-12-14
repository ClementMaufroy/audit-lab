// @vitest-environment jsdom
/**
 * Tests de fumée des écrans : chaque espace s'affiche sans erreur avec des données réalistes.
 * Firebase est remplacé par des données fictives (aucun accès réseau).
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SEED_SCREENS, SEED_STRUCTURE } from "../../src/domain/structure";
import { featureSchema, ideaSchema } from "../../src/domain/schemas";

const meta = { createdAt: 1_700_000_000_000, createdBy: "c", updatedAt: 1_700_000_000_000, updatedBy: "c", deletedAt: null, schemaVersion: 1 as const };
const bands = SEED_STRUCTURE.bands.map((b, k) => ({ id: b.key, name: b.name, subtitle: b.subtitle, order: k + 1, ...meta }));
const modules = SEED_STRUCTURE.modules.map((m, k) => ({ id: m.key, name: m.name, short: m.short, color: m.color, description: m.description, objectives: m.objectives, bandId: m.band, order: k + 1, ...meta }));
const objects = SEED_STRUCTURE.objects.map((o) => ({ id: o.key, name: o.name, description: o.description, sourceModuleId: o.source, userModuleIds: o.users, ...meta }));
const auditSteps = SEED_STRUCTURE.auditSteps.map((n, k) => ({ id: `s${k}`, name: n, order: k + 1, ...meta }));
const templates = SEED_SCREENS.templates.map((t) => ({ id: t.key, name: t.name, kind: t.kind, description: t.description, ...meta }));
const screens = SEED_SCREENS.screens.map((s, k) => ({ id: s.key, name: s.name, parentId: s.parent, templateId: s.template, moduleId: null, objectIds: [], note: s.note, order: k, ...meta }));
const ideas = [
  ideaSchema.parse({ id: "i1", ref: "IDEE-0001", title: "Générer le rapport", status: "validated", moduleId: "rap", objectIds: ["constat"], tags: ["Word"], ...meta }),
  ideaSchema.parse({ id: "i2", ref: "IDEE-0002", title: "Plan annuel", status: "clarify", needsDecision: true, decisionQuestion: "Importer ?", moduleId: "pre", objectIds: ["risque"], ...meta })
];
const features = [
  featureSchema.parse({ id: "f1", ref: "FN-0001", title: "Rapport Word", status: "ready", ideaIds: ["i1"], primaryModuleId: "rap", objectIds: ["constat"], acceptanceCriteria: ["Reprend les constats"], spec: { objective: "Gagner du temps", users: "", preconditions: "", trigger: "", behavior: "Assemble", businessRules: "", interactions: "", edgeCases: "" }, ...meta }),
  featureSchema.parse({ id: "f2", ref: "FN-0002", title: "Fiche constat", status: "toSpecify", primaryModuleId: "cst", ...meta })
];
const dependencies = [{ id: "d1", fromFeatureId: "f1", toFeatureId: "f2", type: "requires" as const, note: "", ...meta }];
const members = [{ id: "c", displayName: "Clément", email: "c@x.fr", color: "#4338CA", active: true }];

const data = {
  ready: true, loadError: false, ideas, members, bands, modules, auditSteps, objects, templates, screens, features, dependencies,
  context: { id: "context", vision: "Un outil simple", constraints: ["Application web"], decisions: [], ...meta },
  memberById: (id: string) => members.find((m) => m.id === id),
  moduleById: (id: string | null) => modules.find((m) => m.id === id),
  objectById: (id: string) => objects.find((o) => o.id === id),
  featureById: (id: string) => features.find((f) => f.id === id)
};

vi.mock("../../src/app/data", () => ({ useAppData: () => data, DataProvider: ({ children }: { children: ReactNode }) => children }));
vi.mock("../../src/app/session", () => ({ useSession: () => ({ uid: "c", member: members[0] }) }));
const noop = () => () => {};
vi.mock("../../src/data/activity", () => ({ subscribeRecentActivity: noop }));
vi.mock("../../src/data/comments", () => ({ subscribeComments: noop, subscribeHistory: noop, addComment: vi.fn(), editComment: vi.fn(), deleteComment: vi.fn() }));
vi.mock("../../src/data/presence", () => ({ subscribePresence: noop, announcePresence: vi.fn() }));
vi.mock("../../src/data/auth", () => ({ signOutUser: vi.fn() }));

afterEach(cleanup);

async function show(path: string, route: string, load: () => Promise<{ default?: unknown } & Record<string, unknown>>, name: string) {
  const mod = await load();
  const Page = mod[name] as () => ReactNode;
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={<Page />} /></Routes></MemoryRouter>);
}

describe("les écrans s'affichent sans erreur", () => {
  it("tableau de bord", async () => {
    await show("/", "/", () => import("../../src/features/dashboard/DashboardPage"), "DashboardPage");
    expect(screen.getByText("Bonjour Clément")).toBeTruthy();
  });
  it("mur d'idées (galerie, Kanban, tableau)", async () => {
    for (const vue of ["galerie", "kanban", "tableau"]) {
      await show(`/idees?vue=${vue}`, "/idees", () => import("../../src/features/ideas/IdeasPage"), "IdeasPage");
      expect(screen.getAllByText("Générer le rapport").length).toBeGreaterThan(0);
      cleanup();
    }
  });
  it("fiche d'idée", async () => {
    await show("/idees/i2", "/idees/:id", () => import("../../src/features/ideas/IdeaPage"), "IdeaPage");
    expect(screen.getByText("Arbitrage requis", { selector: "div" })).toBeTruthy();
    expect(screen.getByText(/n'est pas encore déclaré comme lecteur/)).toBeTruthy();
  });
  it("cartographie avec fiche module", async () => {
    await show("/cartographie?module=rap", "/cartographie", () => import("../../src/features/map/MapPage"), "MapPage");
    expect(screen.getByText("Flux de données entre modules")).toBeTruthy();
  });
  it("écrans et navigation", async () => {
    await show("/ecrans?ecran=mission", "/ecrans", () => import("../../src/features/screens/ScreensPage"), "ScreensPage");
    expect(screen.getByText("Gabarits (squelettes communs)")).toBeTruthy();
  });
  it("paramètres", async () => {
    await show("/parametres", "/parametres", () => import("../../src/features/settings/SettingsPage"), "SettingsPage");
    expect(screen.getByText("Objets métier (données du futur logiciel)")).toBeTruthy();
    const first = auditSteps[0]!.name, last = auditSteps[auditSteps.length - 1]!.name;
    expect((screen.getByRole("button", { name: `Monter l'étape ${first}` }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: `Descendre l'étape ${first}` }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole("button", { name: `Descendre l'étape ${last}` }) as HTMLButtonElement).disabled).toBe(true);
  });
  it("paramètres : refus de suppression visible, confirmation avant de supprimer une donnée", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    await show("/parametres", "/parametres", () => import("../../src/features/settings/SettingsPage"), "SettingsPage");
    const used = objects.find((o) => o.id === "constat")!;
    fireEvent.click(screen.getByRole("button", { name: `Supprimer la donnée ${used.name}` }));
    expect(screen.getByText(/Donnée citée par 1 idée/)).toBeTruthy();
    expect(scroll).toHaveBeenCalled();
    const free = objects.find((o) => !["constat", "risque"].includes(o.id))!;
    fireEvent.click(screen.getByRole("button", { name: `Supprimer la donnée ${free.name}` }));
    expect(screen.getByText(`Supprimer définitivement la donnée « ${free.name} » ?`)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByText(`Supprimer définitivement la donnée « ${free.name} » ?`)).toBeNull();
  });
  it("fonctionnalités et fiche", async () => {
    await show("/fonctionnalites", "/fonctionnalites", () => import("../../src/features/features/FeaturesPage"), "FeaturesPage");
    expect(screen.getByText("Rapport Word")).toBeTruthy();
    cleanup();
    await show("/fonctionnalites/f1", "/fonctionnalites/:id", () => import("../../src/features/features/FeaturePage"), "FeaturePage");
    expect(screen.getByText("Critères d'acceptation")).toBeTruthy();
    expect(screen.getByText(/Nécessite des fonctionnalités pas encore prêtes/)).toBeTruthy();
  });
  it("dépendances, suivi, exports", async () => {
    await show("/dependances", "/dependances", () => import("../../src/features/dependencies/DependenciesPage"), "DependenciesPage");
    expect(screen.getByText("Ordre de développement conseillé")).toBeTruthy();
    cleanup();
    await show("/suivi", "/suivi", () => import("../../src/features/tracking/TrackingPage"), "TrackingPage");
    expect(screen.getByText("Avancement par module")).toBeTruthy();
    expect(screen.getByText("Couverture du processus d'audit")).toBeTruthy();
    expect(screen.getByText(/Étape\(s\) sans fonctionnalité/)).toBeTruthy();
    cleanup();
    await show("/exports", "/exports", () => import("../../src/features/exports/ExportsPage"), "ExportsPage");
    expect(screen.getByText("Export complet pour Claude (fonctionnalités)")).toBeTruthy();
  });
});
