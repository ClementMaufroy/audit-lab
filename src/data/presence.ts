/**
 * Présence : signale quelle fiche chaque membre consulte (lot 2).
 */
import { doc, setDoc } from "firebase/firestore";
import { presenceSchema, type Presence } from "../domain/schemas";
import { firebase } from "./firebase";
import { COLLECTIONS, subscribeCollection } from "./store";

export function subscribePresence(cb: (presences: Presence[]) => void): () => void {
  return subscribeCollection(COLLECTIONS.presence, presenceSchema, cb, () => cb([]));
}

/** `ideaId = null` signale que la personne a quitté la fiche. Les erreurs sont ignorées (signal non critique). */
export function announcePresence(uid: string, ideaId: string | null): void {
  void setDoc(doc(firebase().db, COLLECTIONS.presence, uid), { ideaId, at: Date.now() }).catch(() => {});
}
