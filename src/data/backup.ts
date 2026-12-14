/**
 * Export complet des données en JSON, depuis l'application (lot 5).
 * La restauration se fait par GitHub Actions (scripts/restore.mjs), hors des règles de sécurité.
 */
import { collection, getDocs } from "firebase/firestore";
import { firebaseConfig } from "../config/firebase";
import { BACKUP_COLLECTIONS, HISTORY_PARENTS, makeBackup, type Backup } from "../domain/backupFormat";
import { firebase } from "./firebase";

export async function exportAllData(): Promise<Backup> {
  const { db } = firebase();
  const collections: Record<string, Record<string, Record<string, unknown>>> = {};
  const history: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const name of BACKUP_COLLECTIONS) {
    const snap = await getDocs(collection(db, name));
    collections[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  }
  for (const parent of HISTORY_PARENTS) {
    for (const id of Object.keys(collections[parent] ?? {})) {
      const snap = await getDocs(collection(db, parent, id, "history"));
      if (!snap.empty) history[`${parent}/${id}`] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    }
  }
  return makeBackup(firebaseConfig.projectId, Date.now(), collections, history);
}
