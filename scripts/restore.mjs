// Restauration d'une sauvegarde audit-lab-backup dans Firestore.
// Lancé par .github/workflows/restauration.yml. Écrase les documents de même identifiant,
// recrée ceux qui ont disparu, ne supprime rien. La collection `members` n'est jamais restaurée.
// Usage : FIREBASE_PROJECT_ID=... GOOGLE_APPLICATION_CREDENTIALS=sa.json node scripts/restore.mjs sauvegarde.json
import { readFileSync } from "node:fs";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const file = process.argv[2];
const projectId = process.env.FIREBASE_PROJECT_ID;
if (!file || !projectId) throw new Error("Usage : node scripts/restore.mjs <fichier> (avec FIREBASE_PROJECT_ID).");
const backup = JSON.parse(readFileSync(file, "utf8"));
if (backup.format !== "audit-lab-backup" || backup.version !== 1) throw new Error("Fichier de sauvegarde non reconnu.");

initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();
const writes = [];
for (const [name, docs] of Object.entries(backup.collections ?? {})) {
  if (name === "members") continue;
  for (const [id, data] of Object.entries(docs)) writes.push([db.collection(name).doc(id), data]);
}
for (const [parent, docs] of Object.entries(backup.history ?? {})) {
  const [col, id] = parent.split("/");
  for (const [hid, data] of Object.entries(docs)) writes.push([db.collection(col).doc(id).collection("history").doc(hid), data]);
}
for (let k = 0; k < writes.length; k += 400) {
  const batch = db.batch();
  for (const [ref, data] of writes.slice(k, k + 400)) batch.set(ref, data);
  await batch.commit();
}
console.log(`Restauration terminée : ${writes.length} documents écrits (sauvegarde du ${new Date(backup.exportedAt).toISOString()}).`);
