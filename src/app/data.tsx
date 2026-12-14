/**
 * Données partagées par tous les espaces, chargées une fois et tenues à jour en temps réel.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { subscribeIdeas } from "../data/ideas";
import { subscribeMembers } from "../data/members";
import { subscribeAuditSteps, subscribeBands, subscribeModules, subscribeObjects, subscribeScreens, subscribeTemplates } from "../data/structure";
import type { AuditStep, BusinessObject, Idea, MapBand, Member, Module, Screen, Template } from "../domain/schemas";
import { byOrder } from "../domain/structure";

interface AppData {
  ready: boolean;
  ideas: Idea[];
  members: Member[];
  bands: MapBand[];
  modules: Module[];
  auditSteps: AuditStep[];
  objects: BusinessObject[];
  templates: Template[];
  screens: Screen[];
  memberById: (id: string) => Member | undefined;
  moduleById: (id: string | null) => Module | undefined;
  objectById: (id: string) => BusinessObject | undefined;
}

const DataContext = createContext<AppData | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [bands, setBands] = useState<MapBand[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [auditSteps, setAuditSteps] = useState<AuditStep[]>([]);
  const [objects, setObjects] = useState<BusinessObject[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);

  useEffect(() => {
    const stops = [
      subscribeIdeas(setIdeas),
      subscribeMembers(setMembers),
      subscribeBands(setBands),
      subscribeModules(setModules),
      subscribeAuditSteps(setAuditSteps),
      subscribeObjects(setObjects),
      subscribeTemplates(setTemplates),
      subscribeScreens(setScreens)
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
    return {
      ready: ideas !== null,
      ideas: ideas ?? [],
      members,
      bands: byOrder(live(bands)),
      modules: sortedModules,
      auditSteps: byOrder(live(auditSteps)),
      objects: liveObjects,
      templates: live(templates).sort((a, b) => a.name.localeCompare(b.name, "fr")),
      screens: live(screens),
      memberById: (id) => members_.get(id),
      moduleById: (id) => (id ? modules_.get(id) : undefined),
      objectById: (id) => objects_.get(id)
    };
  }, [ideas, members, bands, modules, auditSteps, objects, templates, screens]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useAppData(): AppData {
  const d = useContext(DataContext);
  if (!d) throw new Error("useAppData doit être utilisé sous <DataProvider>.");
  return d;
}
