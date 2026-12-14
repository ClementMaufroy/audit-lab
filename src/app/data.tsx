/**
 * Données partagées par tous les espaces, chargées une fois et tenues à jour en temps réel.
 * `ready` ne devient vrai que lorsque TOUTES les collections ont été reçues : aucune action
 * d'initialisation ne doit être proposée avant (garde-fou contre les doublons et écrasements).
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { subscribeDependencies, subscribeFeatures, subscribeProjectContext } from "../data/features";
import { subscribeIdeas } from "../data/ideas";
import { subscribeMembers } from "../data/members";
import { subscribeAuditSteps, subscribeBands, subscribeModules, subscribeObjects, subscribeScreens, subscribeTemplates } from "../data/structure";
import type { AuditStep, BusinessObject, Dependency, Feature, Idea, MapBand, Member, Module, ProjectContext, Screen, Template } from "../domain/schemas";
import { byOrder } from "../domain/structure";

interface AppData {
  ready: boolean;
  loadError: boolean;
  ideas: Idea[];
  members: Member[];
  bands: MapBand[];
  modules: Module[];
  auditSteps: AuditStep[];
  objects: BusinessObject[];
  templates: Template[];
  screens: Screen[];
  features: Feature[]; // corbeille comprise (champ deletedAt)
  dependencies: Dependency[];
  context: ProjectContext | null;
  featureById: (id: string) => Feature | undefined;
  memberById: (id: string) => Member | undefined;
  moduleById: (id: string | null) => Module | undefined;
  objectById: (id: string) => BusinessObject | undefined;
}

const DataContext = createContext<AppData | null>(null);

type Key = "ideas" | "members" | "bands" | "modules" | "auditSteps" | "objects" | "templates" | "screens" | "features" | "dependencies" | "context";
const KEYS: Key[] = ["ideas", "members", "bands", "modules", "auditSteps", "objects", "templates", "screens", "features", "dependencies", "context"];

export function DataProvider({ children }: { children: ReactNode }) {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [bands, setBands] = useState<MapBand[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [auditSteps, setAuditSteps] = useState<AuditStep[]>([]);
  const [objects, setObjects] = useState<BusinessObject[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [context, setContext] = useState<ProjectContext | null>(null);
  const [loaded, setLoaded] = useState<Partial<Record<Key, true>>>({});
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const mark = <T,>(key: Key, set: (x: T) => void) => (x: T) => {
      set(x);
      setLoaded((l) => (l[key] ? l : { ...l, [key]: true }));
    };
    const fail = () => setLoadError(true);
    const stops = [
      subscribeIdeas(mark("ideas", setIdeas), fail),
      subscribeMembers(mark("members", setMembers), fail),
      subscribeBands(mark("bands", setBands), fail),
      subscribeModules(mark("modules", setModules), fail),
      subscribeAuditSteps(mark("auditSteps", setAuditSteps), fail),
      subscribeObjects(mark("objects", setObjects), fail),
      subscribeTemplates(mark("templates", setTemplates), fail),
      subscribeScreens(mark("screens", setScreens), fail),
      subscribeFeatures(mark("features", setFeatures), fail),
      subscribeDependencies(mark("dependencies", setDependencies), fail),
      subscribeProjectContext(mark("context", setContext), fail)
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  const value = useMemo<AppData>(() => {
    const live = <T extends { deletedAt: number | null }>(xs: T[]) => xs.filter((x) => x.deletedAt === null);
    const sortedModules = byOrder(live(modules));
    const liveObjects = live(objects).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    const members_ = new Map(members.map((m) => [m.id, m]));
    const modules_ = new Map(sortedModules.map((m) => [m.id, m]));
    const objects_ = new Map(liveObjects.map((o) => [o.id, o]));
    const features_ = new Map(features.map((f) => [f.id, f]));
    return {
      ready: !loadError && KEYS.every((k) => loaded[k]),
      loadError,
      ideas,
      members,
      bands: byOrder(live(bands)),
      modules: sortedModules,
      auditSteps: byOrder(live(auditSteps)),
      objects: liveObjects,
      templates: live(templates).sort((a, b) => a.name.localeCompare(b.name, "fr")),
      screens: live(screens),
      features: [...features].sort((a, b) => a.ref.localeCompare(b.ref)),
      dependencies: live(dependencies),
      context,
      featureById: (id) => features_.get(id),
      memberById: (id) => members_.get(id),
      moduleById: (id) => (id ? modules_.get(id) : undefined),
      objectById: (id) => objects_.get(id)
    };
  }, [ideas, members, bands, modules, auditSteps, objects, templates, screens, features, dependencies, context, loaded, loadError]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useAppData(): AppData {
  const d = useContext(DataContext);
  if (!d) throw new Error("useAppData doit être utilisé sous <DataProvider>.");
  return d;
}
