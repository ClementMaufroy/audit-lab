/**
 * Discussion et historique, communs aux idées et aux fonctionnalités (service transverse).
 */
import { collection, doc, increment, onSnapshot, orderBy, query, updateDoc, where, writeBatch } from "firebase/firestore";
import { commentSchema, historyEntrySchema, type Comment, type HistoryEntry } from "../domain/schemas";
import { firebase } from "./firebase";
import { COLLECTIONS, type Actor } from "./store";

export interface DiscussionTarget {
  kind: "idea" | "feature";
  id: string;
  title: string;
  commentCount: number;
}

const collectionOf = (kind: DiscussionTarget["kind"]) => (kind === "idea" ? COLLECTIONS.ideas : COLLECTIONS.features);

export function subscribeHistory(kind: DiscussionTarget["kind"], id: string, cb: (entries: HistoryEntry[]) => void): () => void {
  const { db } = firebase();
  return onSnapshot(
    query(collection(db, collectionOf(kind), id, "history"), orderBy("at", "desc")),
    (snap) => cb(snap.docs.flatMap((d) => {
      const p = historyEntrySchema.safeParse({ id: d.id, ...d.data() });
      return p.success ? [p.data] : [];
    })),
    (e) => console.error("[data] historique", e)
  );
}

export function subscribeComments(kind: DiscussionTarget["kind"], id: string, cb: (comments: Comment[]) => void): () => void {
  const { db } = firebase();
  return onSnapshot(
    query(collection(db, COLLECTIONS.comments), where("entityType", "==", kind), where("entityId", "==", id)),
    (snap) => cb(snap.docs.flatMap((d) => {
      const p = commentSchema.safeParse({ id: d.id, ...d.data() });
      return p.success ? [p.data] : [];
    })),
    (e) => console.error("[data] commentaires", e)
  );
}

/** Ajoute un commentaire (ou une réponse) et met à jour le compteur, dans le même lot. */
export async function addComment(actor: Actor, target: DiscussionTarget, body: string, parentId: string | null): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  batch.set(doc(collection(db, COLLECTIONS.comments)), {
    entityType: target.kind, entityId: target.id, parentId, body: body.trim(), authorId: actor.uid, createdAt: at, editedAt: null, deletedAt: null
  });
  batch.update(doc(db, collectionOf(target.kind), target.id), { commentCount: increment(1), updatedAt: at, updatedBy: actor.uid });
  batch.set(doc(collection(db, COLLECTIONS.activity)), {
    at, actorId: actor.uid, verb: parentId ? "a répondu sur" : "a commenté", entityType: target.kind, entityId: target.id, entityLabel: target.title.slice(0, 200)
  });
  await batch.commit();
}

export async function editComment(comment: Comment, body: string): Promise<void> {
  await updateDoc(doc(firebase().db, COLLECTIONS.comments, comment.id), { body: body.trim(), editedAt: Date.now() });
}

/** Corbeille d'un commentaire (jamais de suppression définitive) et compteur décrémenté. */
export async function deleteComment(actor: Actor, target: DiscussionTarget, comment: Comment): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.comments, comment.id), { deletedAt: at });
  batch.update(doc(db, collectionOf(target.kind), target.id), { commentCount: increment(target.commentCount > 0 ? -1 : 0), updatedAt: at, updatedBy: actor.uid });
  await batch.commit();
}
