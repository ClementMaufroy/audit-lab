/**
 * Référentiels de structure (lot 3) : étapes de cartographie, modules, étapes d'audit, objets métier.
 * Les vérifications d'intégrité sont faites par src/domain/integrity.ts AVANT d'appeler ces fonctions.
 */
import { arrayRemove, arrayUnion, collection, deleteDoc, doc, getDocsFromServer, limit, query, updateDoc, writeBatch } from "firebase/firestore";
import { UserFacingError } from "./errors";
import type { ModuleMergePlan } from "../domain/integrity";
import { mergeTag } from "../domain/integrity";
import { normalizeObjectLinks } from "../domain/moduleFlows";
import {
  SCHEMA_VERSION, auditStepSchema, businessObjectSchema, mapBandSchema, moduleSchema, screenSchema, templateSchema,
  type AuditStep, type BusinessObject, type Idea, type MapBand, type Module, type Screen, type Template
} from "../domain/schemas";
import { SEED_SCREENS, SEED_STRUCTURE } from "../domain/structure";
import { firebase } from "./firebase";
import { COLLECTIONS, createDocument, subscribeCollection, updateDocument, type Actor, type CollectionName } from "./store";

export const subscribeBands = (cb: (x: MapBand[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.mapBands, mapBandSchema, cb, onError);
export const subscribeModules = (cb: (x: Module[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.modules, moduleSchema, cb, onError);
export const subscribeAuditSteps = (cb: (x: AuditStep[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.auditSteps, auditStepSchema, cb, onError);
export const subscribeObjects = (cb: (x: BusinessObject[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.businessObjects, businessObjectSchema, cb, onError);
export const subscribeTemplates = (cb: (x: Template[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.templates, templateSchema, cb, onError);
export const subscribeScreens = (cb: (x: Screen[]) => void, onError?: (e: Error) => void) => subscribeCollection(COLLECTIONS.screens, screenSchema, cb, onError);

type StructureCollection = "mapBands" | "modules" | "auditSteps" | "businessObjects" | "templates" | "screens";

export function createItem(actor: Actor, col: StructureCollection, data: Record<string, unknown>, label: string): Promise<string> {
  const payload = col === "businessObjects" ? normalizeObjectLinks(data as Pick<BusinessObject, "sourceModuleId" | "userModuleIds">) : data;
  return createDocument(col, actor, payload as Record<string, unknown>, { label, verb: "a ajouté" });
}

export function updateItem<T extends { id: string; name: string }>(actor: Actor, col: StructureCollection, current: T, patch: Partial<T>): Promise<void> {
  const final = col === "businessObjects"
    ? { ...patch, ...normalizeObjectLinks({ ...(current as unknown as BusinessObject), ...(patch as Partial<BusinessObject>) }) }
    : patch;
  const changed = Object.fromEntries(Object.entries(final).filter(([k]) => k in patch || k === "userModuleIds")) as Partial<T>;
  return updateDocument(col, actor, current as T & Record<string, unknown>, changed as Partial<T & Record<string, unknown>>, { label: current.name });
}

/** Suppression définitive d'un élément de référentiel (autorisée seulement s'il n'est pas utilisé). */
export async function deleteItem(col: StructureCollection, id: string): Promise<void> {
  await deleteDoc(doc(firebase().db, col, id));
}

/** Écrit de nouvelles positions en un seul lot. */
export async function writeOrders(actor: Actor, col: StructureCollection, orders: { id: string; order: number }[]): Promise<void> {
  if (orders.length === 0) return;
  const { db } = firebase();
  const batch = writeBatch(db);
  const at = Date.now();
  for (const o of orders) batch.update(doc(db, col, o.id), { order: o.order, updatedAt: at, updatedBy: actor.uid });
  await batch.commit();
}

const meta = (actor: Actor, at: number) => ({ createdAt: at, createdBy: actor.uid, updatedAt: at, updatedBy: actor.uid, deletedAt: null, schemaVersion: SCHEMA_VERSION });

/** Applique une fusion de modules calculée par planModuleMerge, en UN lot atomique. */
export async function applyModuleMerge(actor: Actor, from: Module, into: Module, plan: ModuleMergePlan): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  const action = `fusion du module « ${from.name} » dans « ${into.name} »`;
  for (const u of plan.ideaUpdates) {
    const ref = doc(db, COLLECTIONS.ideas, u.id);
    batch.update(ref, { moduleId: u.moduleId, updatedAt: at, updatedBy: actor.uid });
    batch.set(doc(collection(ref, "history")), { at, by: actor.uid, action, changes: [{ field: "moduleId", before: from.id, after: into.id }] });
  }
  for (const u of plan.screenUpdates) batch.update(doc(db, COLLECTIONS.screens, u.id), { moduleId: u.moduleId, updatedAt: at, updatedBy: actor.uid });
  for (const u of plan.featureUpdates) {
    batch.update(doc(db, COLLECTIONS.features, u.id), { primaryModuleId: u.primaryModuleId, moduleIds: u.moduleIds, updatedAt: at, updatedBy: actor.uid });
  }
  for (const u of plan.objectUpdates) {
    batch.update(doc(db, COLLECTIONS.businessObjects, u.id), { sourceModuleId: u.sourceModuleId, userModuleIds: u.userModuleIds, updatedAt: at, updatedBy: actor.uid });
  }
  batch.update(doc(db, COLLECTIONS.modules, into.id), { objectives: plan.intoObjectives, updatedAt: at, updatedBy: actor.uid });
  batch.delete(doc(db, COLLECTIONS.modules, from.id));
  batch.set(doc(collection(db, COLLECTIONS.activity)), {
    at, actorId: actor.uid, verb: `a fusionné « ${from.name} » dans`, entityType: "module", entityId: into.id, entityLabel: into.name
  });
  await batch.commit();
}

/** Remplace un mot-clé par un autre sur toutes les idées concernées, en un lot. */
export async function applyTagMerge(actor: Actor, ideas: Idea[], from: string, into: string): Promise<void> {
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  for (const i of ideas.filter((x) => x.tags.includes(from))) {
    const ref = doc(db, COLLECTIONS.ideas, i.id);
    const tags = mergeTag(i.tags, from, into);
    batch.update(ref, { tags, updatedAt: at, updatedBy: actor.uid });
    batch.set(doc(collection(ref, "history")), { at, by: actor.uid, action: "fusion de mots-clés", changes: [{ field: "tags", before: i.tags, after: tags }] });
  }
  await batch.commit();
}

/**
 * Garde-fou : vérifie AUPRÈS DU SERVEUR (pas du cache local) qu'une collection est vide.
 * Empêche une initialisation lancée avant le chargement complet des données.
 */
async function assertEmptyOnServer(col: CollectionName, what: string): Promise<void> {
  let snap;
  try {
    snap = await getDocsFromServer(query(collection(firebase().db, col), limit(1)));
  } catch {
    throw new UserFacingError("Impossible de vérifier l'état de la base (connexion ?). Rien n'a été modifié.");
  }
  if (!snap.empty) throw new UserFacingError(`${what} existe déjà dans la base : rien n'a été ajouté. Rechargez la page.`);
}

/** Ajoute ou retire un module lecteur d'un objet métier, sans réécrire la liste (sûr à plusieurs). */
export async function setObjectReader(actor: Actor, object: BusinessObject, moduleId: string, reads: boolean): Promise<void> {
  if (reads && moduleId === object.sourceModuleId) return;
  await updateDoc(doc(firebase().db, COLLECTIONS.businessObjects, object.id), {
    userModuleIds: reads ? arrayUnion(moduleId) : arrayRemove(moduleId),
    updatedAt: Date.now(),
    updatedBy: actor.uid
  });
}

/** Crée en une fois la proposition de départ (structure vide uniquement, vérifiée sur le serveur). */
export async function loadSeedStructure(actor: Actor): Promise<void> {
  await assertEmptyOnServer(COLLECTIONS.modules, "Une structure");
  await assertEmptyOnServer(COLLECTIONS.mapBands, "Une structure");
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  const id = (col: CollectionName) => doc(collection(db, col)).id;
  const bandIds = new Map(SEED_STRUCTURE.bands.map((b) => [b.key, id(COLLECTIONS.mapBands)]));
  const moduleIds = new Map(SEED_STRUCTURE.modules.map((m) => [m.key, id(COLLECTIONS.modules)]));
  const must = (m: Map<string, string>, k: string) => {
    const v = m.get(k);
    if (!v) throw new Error(`Proposition de départ incohérente : ${k}`);
    return v;
  };
  SEED_STRUCTURE.bands.forEach((b, k) => {
    batch.set(doc(db, COLLECTIONS.mapBands, must(bandIds, b.key)), { name: b.name, subtitle: b.subtitle, order: k + 1, ...meta(actor, at) });
  });
  SEED_STRUCTURE.modules.forEach((m, k) => {
    batch.set(doc(db, COLLECTIONS.modules, must(moduleIds, m.key)), {
      name: m.name, short: m.short, color: m.color, description: m.description, objectives: m.objectives,
      bandId: must(bandIds, m.band), order: k + 1, ...meta(actor, at)
    });
  });
  SEED_STRUCTURE.auditSteps.forEach((name, k) => {
    batch.set(doc(db, COLLECTIONS.auditSteps, id(COLLECTIONS.auditSteps)), { name, order: k + 1, ...meta(actor, at) });
  });
  for (const o of SEED_STRUCTURE.objects) {
    batch.set(doc(db, COLLECTIONS.businessObjects, id(COLLECTIONS.businessObjects)), {
      name: o.name, description: o.description, sourceModuleId: must(moduleIds, o.source),
      userModuleIds: o.users.map((u) => must(moduleIds, u)), ...meta(actor, at)
    });
  }
  batch.set(doc(collection(db, COLLECTIONS.activity)), {
    at, actorId: actor.uid, verb: "a chargé la proposition de départ", entityType: "module", entityId: "structure", entityLabel: "Structure du futur logiciel"
  });
  await batch.commit();
}

/**
 * Charge les gabarits et l'exemple de navigation de la maquette (aucun gabarit existant uniquement).
 * Modules et objets métier sont retrouvés par leur nom ; absents, le lien est laissé vide.
 */
export async function loadSeedScreens(actor: Actor, modules: Module[], objects: BusinessObject[]): Promise<void> {
  await assertEmptyOnServer(COLLECTIONS.templates, "Des gabarits");
  await assertEmptyOnServer(COLLECTIONS.screens, "Des écrans");
  const { db } = firebase();
  const at = Date.now();
  const batch = writeBatch(db);
  const templateIds = new Map(SEED_SCREENS.templates.map((t) => [t.key, doc(collection(db, COLLECTIONS.templates)).id]));
  const screenIds = new Map(SEED_SCREENS.screens.map((s) => [s.key, doc(collection(db, COLLECTIONS.screens)).id]));
  const moduleByName = new Map(modules.map((m) => [m.name, m.id]));
  const objectByName = new Map(objects.map((o) => [o.name, o.id]));
  for (const t of SEED_SCREENS.templates) {
    batch.set(doc(db, COLLECTIONS.templates, templateIds.get(t.key) as string), { name: t.name, kind: t.kind, description: t.description, ...meta(actor, at) });
  }
  SEED_SCREENS.screens.forEach((s, k) => {
    batch.set(doc(db, COLLECTIONS.screens, screenIds.get(s.key) as string), {
      name: s.name,
      parentId: s.parent ? screenIds.get(s.parent) ?? null : null,
      templateId: templateIds.get(s.template) ?? null,
      moduleId: s.module ? moduleByName.get(s.module) ?? null : null,
      objectIds: s.objects.map((o) => objectByName.get(o)).filter((x): x is string => typeof x === "string"),
      note: s.note,
      order: k + 1,
      ...meta(actor, at)
    });
  });
  batch.set(doc(collection(db, COLLECTIONS.activity)), {
    at, actorId: actor.uid, verb: "a chargé l'exemple de navigation", entityType: "screen", entityId: "navigation", entityLabel: "Écrans et navigation"
  });
  await batch.commit();
}
