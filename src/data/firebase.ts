/**
 * Point d'entrée unique vers Firebase. Seule la couche data/ importe ce fichier.
 */
import { initializeApp, type FirebaseApp } from "firebase/app";
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from "firebase/firestore";
import { firebaseConfig, isFirebaseConfigured } from "../config/firebase";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export function firebase(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!isFirebaseConfigured) throw new Error("Firebase n'est pas encore configuré (src/config/firebase.ts).");
  if (!app || !auth || !db) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    // Session mémorisée sur le poste : connexion une seule fois (décision D2).
    void setPersistence(auth, browserLocalPersistence);
    // Cache local : l'application reste fluide et tolère une coupure réseau passagère.
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  }
  return { app, auth, db };
}
