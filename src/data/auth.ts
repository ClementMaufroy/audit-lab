/**
 * Authentification : e-mail + mot de passe + liste blanche `members` (décisions D2, D7).
 * Les comptes sont créés par l'équipe dans la console Firebase : pas d'inscription libre.
 */
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { isFirebaseConfigured } from "../config/firebase";
import { memberSchema, type Member } from "../domain/schemas";
import { firebase } from "./firebase";

export type AuthState =
  | { kind: "notConfigured" }
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "notMember"; user: User }
  | { kind: "member"; user: User; member: Member };

export function watchAuth(cb: (s: AuthState) => void): () => void {
  if (!isFirebaseConfigured) {
    cb({ kind: "notConfigured" });
    return () => {};
  }
  const { auth, db } = firebase();
  let stopMember: (() => void) | null = null;
  cb({ kind: "loading" });
  const stopAuth = onAuthStateChanged(auth, (user) => {
    stopMember?.();
    stopMember = null;
    if (!user) return cb({ kind: "signedOut" });
    cb({ kind: "loading" });
    stopMember = onSnapshot(
      doc(db, "members", user.uid),
      (snap) => {
        const parsed = memberSchema.safeParse({ id: snap.id, ...snap.data() });
        if (snap.exists() && parsed.success && parsed.data.active) cb({ kind: "member", user, member: parsed.data });
        else cb({ kind: "notMember", user });
      },
      // Un compte absent de `members` n'a pas le droit de lire : c'est le cas normal d'un inconnu.
      () => cb({ kind: "notMember", user })
    );
  });
  return () => {
    stopMember?.();
    stopAuth();
  };
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
}

/** Envoie l'e-mail de réinitialisation du mot de passe (modèle géré dans la console Firebase). */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(firebase().auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await signOut(firebase().auth);
}
