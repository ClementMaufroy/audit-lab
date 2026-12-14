import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { activitySchema, type Activity } from "../domain/schemas";
import { firebase } from "./firebase";
import { COLLECTIONS } from "./store";

/** Les dernières entrées du fil d'activité, des plus récentes aux plus anciennes. */
export function subscribeRecentActivity(max: number, cb: (items: Activity[]) => void): () => void {
  const { db } = firebase();
  return onSnapshot(
    query(collection(db, COLLECTIONS.activity), orderBy("at", "desc"), limit(max)),
    (snap) => cb(snap.docs.flatMap((d) => {
      const p = activitySchema.safeParse({ id: d.id, ...d.data() });
      return p.success ? [p.data] : [];
    })),
    (e) => console.error("[data] activité", e)
  );
}
