// Publie firestore.rules via l'API Firebase Rules (firebase-admin), avec le compte de service.
// Plus simple et moins exigeant en droits que la commande « firebase deploy ».
// Usage : FIREBASE_PROJECT_ID=... GOOGLE_APPLICATION_CREDENTIALS=sa.json node scripts/deploy-rules.mjs
import { readFileSync } from "node:fs";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getSecurityRules } from "firebase-admin/security-rules";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("FIREBASE_PROJECT_ID manquant.");
initializeApp({ credential: applicationDefault(), projectId });
const source = readFileSync("firestore.rules", "utf8");
const ruleset = await getSecurityRules().releaseFirestoreRulesetFromSource(source);
console.log(`Règles Firestore publiées (${ruleset.name}).`);
