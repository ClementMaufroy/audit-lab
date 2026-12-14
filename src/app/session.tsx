import { createContext, useContext } from "react";
import type { Member } from "../domain/schemas";

export interface Session {
  uid: string;
  member: Member;
}

export const SessionContext = createContext<Session | null>(null);

/** Membre connecté. Utilisable uniquement à l'intérieur de l'application authentifiée. */
export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession doit être utilisé sous <AuthGate>.");
  return s;
}
