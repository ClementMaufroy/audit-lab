/**
 * Configuration publique du projet Firebase.
 * Ce n'est PAS un secret : elle identifie le projet. La sécurité repose sur
 * l'authentification et sur les règles Firestore (firestore.rules).
 */
export const firebaseConfig = {
  apiKey: "AIzaSyAxjrfRf_3lH7dMVcilAyvnsyYVCJuh0SY",
  authDomain: "audit-lab-f3e46.firebaseapp.com",
  projectId: "audit-lab-f3e46",
  storageBucket: "audit-lab-f3e46.firebasestorage.app",
  messagingSenderId: "366636527960",
  appId: "1:366636527960:web:44e421b1a8f129ccaeb52d"
};

export const isFirebaseConfigured = firebaseConfig.apiKey !== "" && firebaseConfig.projectId !== "";
