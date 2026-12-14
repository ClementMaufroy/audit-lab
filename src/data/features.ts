/**
 * Fonctionnalités (V2), contexte du projet (V2) et dépendances (V3).
 */
import { arrayRemove, arrayUnion, collection, doc, onSnapshot, runTransaction, updateDoc, writeBatch } from "firebase/firestore";
import { formatFeatureRef } from "../domain/features";
import {
  SCHEMA_VERSION, dependencySchema, featureSchema, projectContextSchema,
  type Certainty, type Dependency, type DependencyType, type Feature, type FeatureStatus, type Idea, type ProjectContext, type SpecField
} from "../domain/schemas";
import { firebase } from "./firebase";
import { COLLECTIONS, createDocument, restoreDocument, subscribeCollection, trashDocument, updateDocument, type Actor } from "./store";

export const subscribeFeatures = (cb: (x: Feature[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.features, featureSchema, cb, onError);
export const subscribeDependencies = (cb: (x: Dependency[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.dependencies, dependencySchema, cb, onError);

export function subscribeProjectContext(cb: (c: ProjectContext | null) => void, onError?: (e: Error) => void): () => void {
  return onSnapshot(
    doc(firebase().db, COLLECTIONS.project, "context"),
    (snap) => {
      const p = projectContextSchema.safeParse({ id: snap.id, ...snap.data() });
      cb(snap.exists() && p.success ? p.data : null);
    },
    (e) => {
      console.error("[data] contexte", e);
      onError?.(e);
    }
  );
}

const meta = (actor: Actor, at: number) => ({ createdAt: at, createdBy: actor.uid, updatedAt: at, updatedBy: actor.uid, deletedAt: null, schemaVersion: SCHEMA_VERSION });

const emptyFeature = (ref: string, title: string, extra: Partial<Feature>) => ({
  ref, title: title.trim(), description: "", status: "toSpecify", ideaIds: [], primaryModuleId: null, moduleIds: [], screenId: null,
  objectIds: [], spec: { objective: "", users: "", preconditions: "", trigger: "", behavior: "", businessRules: "", interactions: "", edgeCases: "" },
  acceptanceCriteria: [], certainty: {}, validatedBy: null, validatedAt: null, commentCount: 0, ...extra
});

/** Crée une fonctionnalité isolée (numéro de référence, historique et activité en une transaction). */
export async function createFeature(actor: Actor, title: string, extra: Partial<Feature> = {}): Promise<string> {
  const { db } = firebase();
  const ref = doc(collection(db, COLLECTIONS.features));
  const counter = doc(db, COLLECTIONS.counters, "features");
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(counter);
    const n = (snap.exists() ? Number(snap.data().next) || 0 : 0) + 1;
    const at = Date.now();
    tx.set(counter, { next: n });
    tx.set(ref, { ...emptyFeature(formatFeatureRef(n), title, extra), ...meta(actor, at) });
    tx.set(doc(collection(ref, "history")), { at, by: actor.uid, action: "création", changes: [] });
    tx.set(doc(collection(db, COLLECTIONS.activity)), { at, actorId: actor.uid, verb: "a créé la fonctionnalité", entityType: "feature", entityId: ref.id, entityLabel: title.trim().slice(0, 200) });
  });
  return ref.id;
}

/**
 * Transforme une idée en fonctionnalités, en UNE transaction :
 * nouvelles fonctionnalités (reprenant module et données de l'idée), rattachement à des fonctionnalités
 * existantes, passage de l'idée en « Transformée », historique et activité.
 */
export async function transformIdea(actor: Actor, idea: Idea, newTitles: string[], existingFeatureIds: string[]): Promise<string[]> {
  const titles = newTitles.map((t) => t.trim()).filter(Boolean);
  if (titles.length + existingFeatureIds.length === 0) throw new Error("Aucune fonctionnalité indiquée.");
  if (titles.length > 20) throw new Error("20 nouvelles fonctionnalités au plus à la fois.");
  const { db } = firebase();
  const counter = doc(db, COLLECTIONS.counters, "features");
  const refs = titles.map(() => doc(collection(db, COLLECTIONS.features)));
  const ideaRef = doc(db, COLLECTIONS.ideas, idea.id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(counter);
    const start = snap.exists() ? Number(snap.data().next) || 0 : 0;
    const at = Date.now();
    if (titles.length) tx.set(counter, { next: start + titles.length });
    titles.forEach((title, k) => {
      const r = refs[k];
      if (!r) return;
      tx.set(r, {
        ...emptyFeature(formatFeatureRef(start + k + 1), title, {
          ideaIds: [idea.id], primaryModuleId: idea.moduleId, objectIds: idea.objectIds, description: idea.description
        }),
        ...meta(actor, at)
      });
      tx.set(doc(collection(r, "history")), { at, by: actor.uid, action: `création à partir de ${idea.ref}`, changes: [] });
    });
    for (const id of existingFeatureIds) {
      tx.update(doc(db, COLLECTIONS.features, id), { ideaIds: arrayUnion(idea.id), updatedAt: at, updatedBy: actor.uid });
    }
    tx.update(ideaRef, { status: "transformed", updatedAt: at, updatedBy: actor.uid });
    tx.set(doc(collection(ideaRef, "history")), {
      at, by: actor.uid, action: "transformation en fonctionnalités",
      changes: [{ field: "status", before: idea.status, after: "transformed" }]
    });
    tx.set(doc(collection(db, COLLECTIONS.activity)), {
      at, actorId: actor.uid, verb: `a transformé en ${titles.length + existingFeatureIds.length} fonctionnalité(s)`, entityType: "idea", entityId: idea.id, entityLabel: idea.title.slice(0, 200)
    });
  });
  return refs.map((r) => r.id);
}

/** Champs simples (titre, description, statut, module principal, écran). */
export function updateFeature(actor: Actor, f: Feature, patch: Partial<Feature>, verb?: string): Promise<void> {
  return updateDocument(COLLECTIONS.features, actor, f, patch, { label: f.title, verb });
}

/** Une rubrique de spécification, écrite seule (deux personnes peuvent remplir deux rubriques en même temps). */
export async function updateSpecField(actor: Actor, f: Feature, field: SpecField, value: string): Promise<void> {
  await writeWithHistory(actor, f, `spec.${field}`, f.spec[field], value);
}

export async function setCertainty(actor: Actor, f: Feature, key: string, value: Certainty): Promise<void> {
  await writeWithHistory(actor, f, `certainty.${key}`, f.certainty[key] ?? "hypothesis", value);
}

async function writeWithHistory(actor: Actor, f: Feature, path: string, before: unknown, after: unknown): Promise<void> {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  const { db } = firebase();
  const at = Date.now();
  const ref = doc(db, COLLECTIONS.features, f.id);
  const batch = writeBatch(db);
  batch.update(ref, { [path]: after, updatedAt: at, updatedBy: actor.uid });
  batch.set(doc(collection(ref, "history")), { at, by: actor.uid, action: "modification", changes: [{ field: path, before, after }] });
  await batch.commit();
}

type FeatureList = "acceptanceCriteria" | "objectIds" | "moduleIds" | "ideaIds";

/** Ajout ou retrait d'un élément de liste, sûr à plusieurs. */
export async function changeFeatureList(actor: Actor, f: Feature, field: FeatureList, value: string, add: boolean): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const ref = doc(db, COLLECTIONS.features, f.id);
  const before = f[field];
  const after = add ? (before.includes(value) ? before : [...before, value]) : before.filter((x) => x !== value);
  const batch = writeBatch(db);
  batch.update(ref, { [field]: add ? arrayUnion(value) : arrayRemove(value), updatedAt: at, updatedBy: actor.uid });
  batch.set(doc(collection(ref, "history")), { at, by: actor.uid, action: "modification", changes: [{ field, before, after }] });
  await batch.commit();
}

export async function changeFeatureStatus(actor: Actor, f: Feature, to: FeatureStatus, label: string): Promise<void> {
  const extra = to === "done" ? { validatedBy: actor.uid, validatedAt: Date.now() } : f.status === "done" ? { validatedBy: null, validatedAt: null } : {};
  await updateDocument(COLLECTIONS.features, actor, f, { status: to, ...extra }, { label: f.title, verb: `a passé en « ${label} »` });
}

export const trashFeature = (actor: Actor, f: Feature) => trashDocument(COLLECTIONS.features, actor, f, f.title);
export const restoreFeature = (actor: Actor, f: Feature) => restoreDocument(COLLECTIONS.features, actor, f, f.title);

// ---------------------------------------------------------------- Contexte du projet

export async function saveProjectContext(actor: Actor, current: ProjectContext | null, patch: Partial<Pick<ProjectContext, "vision" | "constraints" | "decisions">>): Promise<void> {
  if (!current) {
    const at = Date.now();
    const { db } = firebase();
    const batch = writeBatch(db);
    batch.set(doc(db, COLLECTIONS.project, "context"), { vision: "", constraints: [], decisions: [], ...patch, ...meta(actor, at) });
    await batch.commit();
    return;
  }
  const ref = doc(firebase().db, COLLECTIONS.project, "context");
  await updateDoc(ref, { ...patch, updatedAt: Date.now(), updatedBy: actor.uid });
}

export async function changeContextList(actor: Actor, field: "constraints" | "decisions", value: string, add: boolean): Promise<void> {
  await updateDoc(doc(firebase().db, COLLECTIONS.project, "context"), {
    [field]: add ? arrayUnion(value) : arrayRemove(value), updatedAt: Date.now(), updatedBy: actor.uid
  });
}

// ---------------------------------------------------------------- Dépendances

export function createDependency(actor: Actor, from: string, to: string, type: DependencyType, note: string): Promise<string> {
  return createDocument(COLLECTIONS.dependencies, actor, { fromFeatureId: from, toFeatureId: to, type, note: note.trim() }, { label: "dépendance" });
}

export async function deleteDependency(id: string): Promise<void> {
  const { db } = firebase();
  const batch = writeBatch(db);
  batch.delete(doc(db, COLLECTIONS.dependencies, id));
  await batch.commit();
}
