/**
 * Tests des règles de sécurité, exécutés contre l'émulateur Firestore :
 *   npm run test:rules
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

let env: RulesTestEnvironment;
const now = 1_700_000_000_000;
const meta = (uid: string) => ({ createdAt: now, createdBy: uid, updatedAt: now, updatedBy: uid, deletedAt: null, schemaVersion: 1 });
const idea = (uid: string, extra: Record<string, unknown> = {}) => ({ ref: "IDEE-0001", title: "Générer le rapport", status: "new", commentCount: 0, ...meta(uid), ...extra });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-audit-lab",
    firestore: { rules: readFileSync("firestore.rules", "utf8") }
  });
});
afterAll(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "members/alice"), { displayName: "Alice", email: "a@x.fr", color: "#4338CA", active: true });
    await setDoc(doc(db, "members/bob"), { displayName: "Bob", email: "b@x.fr", color: "#0F766E", active: true });
    await setDoc(doc(db, "members/old"), { displayName: "Ancien", email: "o@x.fr", color: "#000000", active: false });
    await setDoc(doc(db, "ideas/i1"), idea("alice"));
    await setDoc(doc(db, "comments/c1"), { entityType: "idea", entityId: "i1", parentId: null, body: "Bien vu", authorId: "alice", createdAt: now, editedAt: null, deletedAt: null });
    await setDoc(doc(db, "counters/ideas"), { next: 1 });
  });
});

const as = (uid: string | null) => (uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore());

describe("accès", () => {
  it("refuse toute lecture à une personne non connectée", async () => {
    await assertFails(getDoc(doc(as(null), "ideas/i1")));
  });
  it("refuse un compte Google qui n'est pas membre", async () => {
    await assertFails(getDoc(doc(as("intrus"), "ideas/i1")));
  });
  it("refuse un membre désactivé", async () => {
    await assertFails(getDoc(doc(as("old"), "ideas/i1")));
  });
  it("autorise un membre actif à lire", async () => {
    await assertSucceeds(getDoc(doc(as("bob"), "ideas/i1")));
  });
  it("interdit à quiconque de modifier la liste des membres", async () => {
    await assertFails(setDoc(doc(as("alice"), "members/intrus"), { displayName: "X", email: "x@x.fr", color: "#000000", active: true }));
    await assertFails(updateDoc(doc(as("alice"), "members/alice"), { active: false }));
  });
});

describe("idées", () => {
  it("autorise un membre à créer une idée à son nom", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "ideas/i2"), idea("bob", { ref: "IDEE-0002" })));
  });
  it("refuse une idée créée au nom de quelqu'un d'autre", async () => {
    await assertFails(setDoc(doc(as("bob"), "ideas/i2"), idea("alice", { ref: "IDEE-0002" })));
  });
  it("refuse une idée sans titre ou mal référencée", async () => {
    await assertFails(setDoc(doc(as("bob"), "ideas/i2"), idea("bob", { ref: "IDEE-0002", title: "" })));
    await assertFails(setDoc(doc(as("bob"), "ideas/i2"), idea("bob", { ref: "IDEA-2" })));
  });
  it("autorise tout membre à modifier l'idée d'un autre (droits égaux, D7)", async () => {
    await assertSucceeds(updateDoc(doc(as("bob"), "ideas/i1"), { title: "Nouveau titre", updatedBy: "bob", updatedAt: now + 1 }));
  });
  it("interdit de réécrire l'auteur, la date de création ou la référence", async () => {
    await assertFails(updateDoc(doc(as("bob"), "ideas/i1"), { createdBy: "bob", updatedBy: "bob", updatedAt: now + 1 }));
    await assertFails(updateDoc(doc(as("bob"), "ideas/i1"), { ref: "IDEE-9999", updatedBy: "bob", updatedAt: now + 1 }));
  });
  it("interdit la suppression définitive", async () => {
    await assertFails(deleteDoc(doc(as("alice"), "ideas/i1")));
  });
  it("refuse un compteur de commentaires négatif", async () => {
    await assertFails(updateDoc(doc(as("bob"), "ideas/i1"), { commentCount: -1, updatedBy: "bob", updatedAt: now + 1 }));
  });
  it("autorise un membre à soutenir une idée", async () => {
    await assertSucceeds(updateDoc(doc(as("bob"), "ideas/i1"), { "reactions.bob": true, updatedBy: "bob", updatedAt: now + 1 }));
  });
});

describe("historique, commentaires, activité, compteurs", () => {
  it("historique : ajout au nom de la personne connectée, jamais modifié", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "ideas/i1/history/h1"), { at: now, by: "bob", action: "modification", changes: [] }));
    await assertFails(setDoc(doc(as("bob"), "ideas/i1/history/h2"), { at: now, by: "alice", action: "x", changes: [] }));
    await assertFails(updateDoc(doc(as("bob"), "ideas/i1/history/h1"), { action: "falsifié" }));
  });
  it("commentaires : création au nom de la personne connectée", async () => {
    const c = { entityType: "idea", entityId: "i1", parentId: null, body: "Avis", createdAt: now, editedAt: null, deletedAt: null };
    await assertSucceeds(setDoc(doc(as("bob"), "comments/c2"), { ...c, authorId: "bob" }));
    await assertFails(setDoc(doc(as("bob"), "comments/c3"), { ...c, authorId: "alice" }));
    await assertFails(setDoc(doc(as("bob"), "comments/c4"), { ...c, authorId: "bob", body: "" }));
  });
  it("commentaires : seul l'auteur modifie le sien", async () => {
    await assertSucceeds(updateDoc(doc(as("alice"), "comments/c1"), { body: "Bien vu !", editedAt: now + 1 }));
    await assertFails(updateDoc(doc(as("bob"), "comments/c1"), { body: "Modifié par Bob" }));
    await assertFails(deleteDoc(doc(as("alice"), "comments/c1")));
  });
  it("activité : ajout seulement, au nom de la personne connectée", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "activity/a1"), { at: now, actorId: "bob", verb: "a créé", entityType: "idea", entityId: "i1", entityLabel: "x" }));
    await assertFails(setDoc(doc(as("bob"), "activity/a2"), { at: now, actorId: "alice", verb: "a créé", entityType: "idea", entityId: "i1", entityLabel: "x" }));
  });
  it("compteurs : idées uniquement +1, fonctionnalités jusqu'à +20", async () => {
    await assertSucceeds(updateDoc(doc(as("bob"), "counters/ideas"), { next: 2 }));
    await assertFails(updateDoc(doc(as("bob"), "counters/ideas"), { next: 10 }));
    await assertSucceeds(setDoc(doc(as("bob"), "counters/features"), { next: 3 }));
    await assertSucceeds(updateDoc(doc(as("bob"), "counters/features"), { next: 5 }));
    await assertFails(updateDoc(doc(as("bob"), "counters/features"), { next: 50 }));
    await assertFails(updateDoc(doc(as("bob"), "counters/features"), { next: 4 }));
  });
});

describe("fonctionnalités, dépendances, contexte", () => {
  const feature = (uid: string, extra: Record<string, unknown> = {}) => ({ ref: "FN-0001", title: "Générer le rapport", status: "toSpecify", commentCount: 0, ...meta(uid), ...extra });
  it("crée une fonctionnalité à son nom, référence immuable, jamais supprimée", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "features/f1"), feature("bob")));
    await assertFails(setDoc(doc(as("bob"), "features/f2"), feature("bob", { ref: "IDEE-0001" })));
    await assertFails(updateDoc(doc(as("bob"), "features/f1"), { ref: "FN-0009", updatedBy: "bob", updatedAt: now + 1 }));
    await assertSucceeds(updateDoc(doc(as("alice"), "features/f1"), { "spec.objective": "x", updatedBy: "alice", updatedAt: now + 1 }));
    await assertFails(deleteDoc(doc(as("bob"), "features/f1")));
  });
  it("refuse une dépendance d'une fonctionnalité vers elle-même", async () => {
    const dep = { fromFeatureId: "a", toFeatureId: "b", type: "requires", note: "", ...meta("bob") };
    await assertSucceeds(setDoc(doc(as("bob"), "dependencies/d1"), dep));
    await assertFails(setDoc(doc(as("bob"), "dependencies/d2"), { ...dep, toFeatureId: "a" }));
    await assertFails(setDoc(doc(as("bob"), "dependencies/d3"), { ...dep, type: "autre" }));
    await assertSucceeds(deleteDoc(doc(as("bob"), "dependencies/d1")));
  });
  it("le contexte projet se modifie mais ne se supprime pas", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "project/context"), { vision: "x", constraints: [], decisions: [], ...meta("bob") }));
    await assertFails(deleteDoc(doc(as("bob"), "project/context")));
  });
});

describe("présence", () => {
  it("chacun ne déclare que sa propre présence", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "presence/bob"), { ideaId: "i1", at: now }));
    await assertFails(setDoc(doc(as("bob"), "presence/alice"), { ideaId: "i1", at: now }));
    await assertFails(setDoc(doc(as("intrus"), "presence/intrus"), { ideaId: "i1", at: now }));
  });
});

describe("référentiels", () => {
  it("autorise un membre à créer et supprimer un module", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "modules/m1"), { name: "Rapports", short: "RA", color: "#EA580C", order: 1, ...meta("bob") }));
    await assertSucceeds(deleteDoc(doc(as("bob"), "modules/m1")));
  });
  it("refuse une collection inconnue", async () => {
    await assertFails(setDoc(doc(as("bob"), "secrets/s1"), { name: "x", ...meta("bob") }));
  });
});
