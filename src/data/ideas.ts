/**
 * Accès aux idées, à leurs commentaires et à leur historique (lot 1).
 */
import {
  arrayRemove, arrayUnion, collection, deleteField, doc, increment, onSnapshot, orderBy, query, runTransaction, updateDoc, where, writeBatch
} from "firebase/firestore";
import { formatIdeaRef } from "../domain/ideas";
import {
  SCHEMA_VERSION, commentSchema, historyEntrySchema, ideaSchema,
  type Comment, type HistoryEntry, type Idea
} from "../domain/schemas";
import { firebase } from "./firebase";
import { COLLECTIONS, restoreDocument, subscribeCollection, trashDocument, updateDocument, type Actor } from "./store";

export function subscribeIdeas(cb: (ideas: Idea[]) => void, onError?: (e: Error) => void): () => void {
  return subscribeCollection(COLLECTIONS.ideas, ideaSchema, cb, onError);
}

/**
 * Crée une idée en UNE transaction : numéro de référence, idée, historique et activité.
 */
export async function createIdea(actor: Actor, input: { title: string; description: string }): Promise<{ id: string; ref: string }> {
  const { db } = firebase();
  const ideaRef = doc(collection(db, COLLECTIONS.ideas));
  const counterRef = doc(db, COLLECTIONS.counters, "ideas");
  const title = input.title.trim();
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const n = (snap.exists() ? Number(snap.data().next) || 0 : 0) + 1;
    const ref = formatIdeaRef(n);
    const at = Date.now();
    tx.set(counterRef, { next: n });
    tx.set(ideaRef, {
      ref, title, description: input.description.trim(),
      problem: "", desiredBehavior: "", expectedBenefit: "",
      auditStepId: null, moduleId: null, priority: null, status: "new",
      needsDecision: false, decisionQuestion: "", tags: [], links: [], objectIds: [], reactions: {}, commentCount: 0,
      createdAt: at, createdBy: actor.uid, updatedAt: at, updatedBy: actor.uid, deletedAt: null, schemaVersion: SCHEMA_VERSION
    });
    tx.set(doc(collection(ideaRef, "history")), { at, by: actor.uid, action: "création", changes: [] });
    tx.set(doc(collection(db, COLLECTIONS.activity)), {
      at, actorId: actor.uid, verb: "a proposé", entityType: "idea", entityId: ideaRef.id, entityLabel: title.slice(0, 200)
    });
    return { id: ideaRef.id, ref };
  });
}

/** Modifie des champs d'une idée (historique automatique). `verb` alimente le fil d'activité. */
export function updateIdea(actor: Actor, idea: Idea, patch: Partial<Idea>, verb?: string): Promise<void> {
  return updateDocument(COLLECTIONS.ideas, actor, idea, patch, { label: idea.title, verb });
}

/** Soutien : bascule la réaction de la personne connectée, sans entrée d'historique. */
export async function toggleReaction(actor: Actor, idea: Idea): Promise<void> {
  const { db } = firebase();
  const has = idea.reactions[actor.uid] === true;
  await updateDoc(doc(db, COLLECTIONS.ideas, idea.id), {
    [`reactions.${actor.uid}`]: has ? deleteField() : true,
    updatedAt: Date.now(),
    updatedBy: actor.uid
  });
}

export const trashIdea = (actor: Actor, idea: Idea) => trashDocument(COLLECTIONS.ideas, actor, idea, idea.title);
export const restoreIdea = (actor: Actor, idea: Idea) => restoreDocument(COLLECTIONS.ideas, actor, idea, idea.title);

// ---------------------------------------------------------------- Historique

export function subscribeIdeaHistory(ideaId: string, cb: (entries: HistoryEntry[]) => void): () => void {
  const { db } = firebase();
  return onSnapshot(
    query(collection(db, COLLECTIONS.ideas, ideaId, "history"), orderBy("at", "desc")),
    (snap) => cb(snap.docs.flatMap((d) => {
      const p = historyEntrySchema.safeParse({ id: d.id, ...d.data() });
      return p.success ? [p.data] : [];
    })),
    (e) => console.error("[data] historique", e)
  );
}

// ---------------------------------------------------------------- Commentaires

export function subscribeIdeaComments(ideaId: string, cb: (comments: Comment[]) => void): () => void {
  const { db } = firebase();
  return onSnapshot(
    query(collection(db, COLLECTIONS.comments), where("entityType", "==", "idea"), where("entityId", "==", ideaId)),
    (snap) => cb(snap.docs.flatMap((d) => {
      const p = commentSchema.safeParse({ id: d.id, ...d.data() });
      return p.success ? [p.data] : [];
    })),
    (e) => console.error("[data] commentaires", e)
  );
}

/** Ajoute un commentaire (ou une réponse) et met à jour le compteur de l'idée, dans le même lot. */
export async function addComment(actor: Actor, idea: Idea, body: string, parentId: string | null): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  batch.set(doc(collection(db, COLLECTIONS.comments)), {
    entityType: "idea", entityId: idea.id, parentId, body: body.trim(), authorId: actor.uid, createdAt: at, editedAt: null, deletedAt: null
  });
  batch.update(doc(db, COLLECTIONS.ideas, idea.id), { commentCount: increment(1), updatedAt: at, updatedBy: actor.uid });
  batch.set(doc(collection(db, COLLECTIONS.activity)), {
    at, actorId: actor.uid, verb: parentId ? "a répondu sur" : "a commenté", entityType: "idea", entityId: idea.id, entityLabel: idea.title.slice(0, 200)
  });
  await batch.commit();
}

export async function editComment(comment: Comment, body: string): Promise<void> {
  const { db } = firebase();
  await updateDoc(doc(db, COLLECTIONS.comments, comment.id), { body: body.trim(), editedAt: Date.now() });
}

/** Corbeille d'un commentaire (jamais de suppression définitive) et compteur décrémenté. */
export async function deleteComment(actor: Actor, idea: Idea, comment: Comment): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.comments, comment.id), { deletedAt: at });
  batch.update(doc(db, COLLECTIONS.ideas, idea.id), {
    commentCount: increment(idea.commentCount > 0 ? -1 : 0), updatedAt: at, updatedBy: actor.uid
  });
  await batch.commit();
}

// ---------------------------------------------------------------- Listes : ajouts et retraits sûrs à plusieurs

type ListField = "tags" | "links" | "objectIds";

/**
 * Ajoute ou retire UN élément d'une liste de l'idée sans réécrire la liste entière :
 * deux ajouts simultanés par deux personnes sont ainsi tous les deux conservés.
 */
export async function changeIdeaList(actor: Actor, idea: Idea, field: ListField, value: Idea[ListField][number], add: boolean): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const ref = doc(db, COLLECTIONS.ideas, idea.id);
  const before = idea[field] as unknown[];
  const same = (x: unknown) => JSON.stringify(x) === JSON.stringify(value);
  const after = add ? (before.some(same) ? before : [...before, value]) : before.filter((x) => !same(x));
  const batch = writeBatch(db);
  batch.update(ref, { [field]: add ? arrayUnion(value) : arrayRemove(value), updatedAt: at, updatedBy: actor.uid });
  batch.set(doc(collection(ref, "history")), { at, by: actor.uid, action: "modification", changes: [{ field, before, after }] });
  await batch.commit();
}
