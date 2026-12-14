// Sauvegarde complète de Firestore au format audit-lab-backup (voir src/domain/backupFormat.ts).
// Lancé par .github/workflows/sauvegarde.yml avec un compte de service (hors règles de sécurité).
// Usage : FIREBASE_PROJECT_ID=... GOOGLE_APPLICATION_CREDENTIALS=sa.json node scripts/backup.mjs > sauvegarde.json
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Doit rester identique à BACKUP_COLLECTIONS et HISTORY_PARENTS (vérifié par tests/unit/scripts.test.ts).
const BACKUP_COLLECTIONS = ["members", "ideas", "comments", "activity", "counters", "modules", "mapBands", "auditSteps", "businessObjects", "templates", "screens", "features", "dependencies", "project"];
const HISTORY_PARENTS = ["ideas", "modules", "businessObjects", "screens", "templates", "features"];

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("FIREBASE_PROJECT_ID manquant.");
initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();

const collections = {};
const history = {};
for (const name of BACKUP_COLLECTIONS) {
  const snap = await db.collection(name).get();
  collections[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
}
for (const parent of HISTORY_PARENTS) {
  for (const id of Object.keys(collections[parent])) {
    const snap = await db.collection(parent).doc(id).collection("history").get();
    if (!snap.empty) history[`${parent}/${id}`] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  }
}
process.stdout.write(JSON.stringify({ format: "audit-lab-backup", version: 1, exportedAt: Date.now(), projectId, collections, history }));
const total = Object.values(collections).reduce((n, c) => n + Object.keys(c).length, 0);
console.error(`Sauvegarde : ${total} documents, ${Object.keys(history).length} historiques.`);
