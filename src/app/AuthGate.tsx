import { FlaskConical, LogOut } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { signInWithGoogle, signOutUser, watchAuth, type AuthState } from "../data/auth";
import { Button } from "../ui/primitives";
import { SessionContext } from "./session";

/** Laisse entrer uniquement les membres actifs (liste blanche `members`). */
export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ kind: "loading" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => watchAuth(setState), []);

  const signIn = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setError("La connexion n'a pas abouti. Réessayez ; si le problème persiste, vérifiez que la fenêtre Google n'est pas bloquée.");
      }
    }
  };

  if (state.kind === "member") {
    return <SessionContext.Provider value={{ uid: state.user.uid, member: state.member }}>{children}</SessionContext.Provider>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-5">
      <div className="al-fade w-full max-w-md rounded-3xl border border-line bg-surface p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-ink">
            <FlaskConical size={22} aria-hidden="true" />
          </span>
          <div>
            <div className="text-lg font-bold">Audit Lab</div>
            <div className="text-sm text-muted">Atelier de conception collaborative</div>
          </div>
        </div>

        {state.kind === "loading" && <p className="text-muted">Chargement…</p>}

        {state.kind === "notConfigured" && (
          <p className="text-muted">
            Le projet Firebase n'est pas encore relié à l'application. Renseignez <code>src/config/firebase.ts</code>.
          </p>
        )}

        {state.kind === "signedOut" && (
          <>
            <p className="mt-0 mb-5 text-muted">Connectez-vous avec votre compte Google. Vous ne le ferez qu'une fois sur ce poste.</p>
            <Button variant="primary" className="w-full" onClick={signIn}>
              Se connecter avec Google
            </Button>
            {error && <p role="alert" className="mt-3 text-sm text-warn-ink">{error}</p>}
          </>
        )}

        {state.kind === "notMember" && (
          <>
            <p className="mt-0 text-muted">
              Ce compte ({state.user.email}) n'est pas encore autorisé. Transmettez cet identifiant à la personne qui gère le projet Firebase :
            </p>
            <p className="rounded-lg bg-surface-2 p-3 font-mono text-sm break-all select-all">{state.user.uid}</p>
            <Button variant="ghost" onClick={() => void signOutUser()}>
              <LogOut size={16} aria-hidden="true" /> Utiliser un autre compte
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
