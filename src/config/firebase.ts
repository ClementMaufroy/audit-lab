/**
 * Configuration publique du projet Firebase.
 * Ce n'est PAS un secret : elle identifie le projet. La sécurité repose sur
 * l'authentification Google et sur les règles Firestore (firestore.rules).
 * À renseigner une fois le projet Firebase créé (voir docs/ARCHITECTURE.md).
 */
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

export const isFirebaseConfigured = firebaseConfig.apiKey !== "" && firebaseConfig.projectId !== "";
