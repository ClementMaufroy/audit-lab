/**
 * Données partagées par tous les espaces, chargées une fois et tenues à jour en temps réel.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { subscribeIdeas } from "../data/ideas";
import { subscribeMembers } from "../data/members";
import type { Idea, Member } from "../domain/schemas";

interface AppData {
  ready: boolean;
  ideas: Idea[];
  members: Member[];
  memberById: (id: string) => Member | undefined;
}

const DataContext = createContext<AppData | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    const stops = [subscribeIdeas(setIdeas), subscribeMembers(setMembers)];
    return () => stops.forEach((stop) => stop());
  }, []);

  const value = useMemo<AppData>(() => {
    const byId = new Map(members.map((m) => [m.id, m]));
    return { ready: ideas !== null, ideas: ideas ?? [], members, memberById: (id) => byId.get(id) };
  }, [ideas, members]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useAppData(): AppData {
  const d = useContext(DataContext);
  if (!d) throw new Error("useAppData doit être utilisé sous <DataProvider>.");
  return d;
}
