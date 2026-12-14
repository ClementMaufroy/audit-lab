/**
 * Socle d'accès aux données, commun à tous les objets.
 * - Lecture : abonnement temps réel à une collection entière, validée par son schéma Zod
 *   (tout est chargé en mémoire, voir docs/ARCHITECTURE.md).
 * - Écriture : création et modification champ par champ, avec historique et fil
 *   d'activité écrits dans LE MÊME lot atomique.
 */
import {
  collection, doc, onSnapshot, runTransaction, writeBatch,
  type DocumentReference, type WriteBatch
} from "firebase/firestore";
import type { z } from "zod";
import { diffFields } from "../domain/ideas";
import { SCHEMA_VERSION, type EntityType } from "../domain/schemas";
import { firebase } from "./firebase";

export const COLLECTIONS = {
  members: "members",
  ideas: "ideas",
  modules: "modules",
  mapBands: "mapBands",
  auditSteps: "auditSteps",
  businessObjects: "businessObjects",
  templates: "templates",
  screens: "screens",
  comments: "comments",
  activity: "activity",
  counters: "counters",
  presence: "presence",
  features: "features",
  dependencies: "dependencies",
  project: "project"
} as const;
export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Collections dont chaque document garde un historique de ses modifications. */
const HISTORIZED: Partial<Record<CollectionName, EntityType>> = {
  ideas: "idea",
  modules: "module",
  businessObjects: "businessObject",
  screens: "screen",
  templates: "template",
  features: "feature"
};

export function subscribeCollection<S extends z.ZodType>(
  name: CollectionName,
  schema: S,
  onData: (items: z.infer<S>[]) => void,
  onError?: (e: Error) => void
): () => void {
  const { db } = firebase();
  return onSnapshot(
    collection(db, name),
    (snap) => {
      const items: z.infer<S>[] = [];
      for (const d of snap.docs) {
        const parsed = schema.safeParse({ id: d.id, ...d.data() });
        if (parsed.success) items.push(parsed.data);
        else console.warn(`[data] document ignoré ${name}/${d.id}`, parsed.error.issues);
      }
      onData(items);
    },
    (e) => {
      console.error(`[data] ${name}`, e);
      onError?.(e);
    }
  );
}

export interface Actor {
  uid: string;
}

export function newId(name: CollectionName): string {
  return doc(collection(firebase().db, name)).id;
}

function logActivity(batch: WriteBatch, actor: Actor, verb: string, entityType: EntityType, entityId: string, entityLabel: string, at: number) {
  const ref = doc(collection(firebase().db, COLLECTIONS.activity));
  batch.set(ref, { at, actorId: actor.uid, verb, entityType, entityId, entityLabel: entityLabel.slice(0, 200) });
}

function logHistory(batch: WriteBatch, parent: DocumentReference, actor: Actor, action: string, changes: { field: string; before: unknown; after: unknown }[], at: number) {
  const ref = doc(collection(parent, "history"));
  batch.set(ref, { at, by: actor.uid, action, changes: JSON.parse(JSON.stringify(changes)) });
}

/** Crée un document avec ses champs communs, son historique et une entrée d'activité. */
export async function createDocument(
  name: CollectionName,
  actor: Actor,
  data: Record<string, unknown>,
  opts: { id?: string; label: string; verb?: string }
): Promise<string> {
  const { db } = firebase();
  const at = Date.now();
  const ref = doc(db, name, opts.id ?? newId(name));
  const batch = writeBatch(db);
  batch.set(ref, { ...data, createdAt: at, createdBy: actor.uid, updatedAt: at, updatedBy: actor.uid, deletedAt: null, schemaVersion: SCHEMA_VERSION });
  const entityType = HISTORIZED[name];
  if (entityType) {
    logHistory(batch, ref, actor, "création", [], at);
    logActivity(batch, actor, opts.verb ?? "a créé", entityType, ref.id, opts.label, at);
  }
  await batch.commit();
  return ref.id;
}

/**
 * Modifie uniquement les champs qui ont changé (pas d'écrasement de la fiche entière),
 * et trace ces changements. Ne fait rien si aucun champ ne change.
 */
export async function updateDocument<T extends Record<string, unknown>>(
  name: CollectionName,
  actor: Actor,
  current: T & { id: string },
  patch: Partial<T>,
  opts: { label: string; verb?: string; action?: string }
): Promise<void> {
  const changes = diffFields(current, patch);
  if (changes.length === 0) return;
  const { db } = firebase();
  const at = Date.now();
  const ref = doc(db, name, current.id);
  const batch = writeBatch(db);
  const fields = Object.fromEntries(changes.map((c) => [c.field, c.after]));
  batch.update(ref, { ...fields, updatedAt: at, updatedBy: actor.uid });
  const entityType = HISTORIZED[name];
  if (entityType) {
    logHistory(batch, ref, actor, opts.action ?? "modification", changes, at);
    if (opts.verb) logActivity(batch, actor, opts.verb, entityType, current.id, opts.label, at);
  }
  await batch.commit();
}

/** Corbeille : jamais de suppression définitive depuis l'application (D7, D8). */
export async function trashDocument(name: CollectionName, actor: Actor, current: { id: string; deletedAt: number | null }, label: string) {
  await updateDocument(name, actor, current, { deletedAt: Date.now() }, { label, verb: "a mis à la corbeille", action: "corbeille" });
}

export async function restoreDocument(name: CollectionName, actor: Actor, current: { id: string; deletedAt: number | null }, label: string) {
  await updateDocument(name, actor, current, { deletedAt: null }, { label, verb: "a restauré", action: "restauration" });
}

/** Compteur transactionnel pour les références lisibles (IDEE-0042). */
export async function nextCounter(counter: "ideas"): Promise<number> {
  const { db } = firebase();
  const ref = doc(db, COLLECTIONS.counters, counter);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const next = ((snap.exists() ? (snap.data().next as number) : 0) || 0) + 1;
    tx.set(ref, { next });
    return next;
  });
}
