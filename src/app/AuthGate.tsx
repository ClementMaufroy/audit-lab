import { FlaskConical, LogOut } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { sendPasswordReset, signInWithEmail, signOutUser, watchAuth, type AuthState } from "../data/auth";
import { Button } from "../ui/primitives";
import { SessionContext } from "./session";

const inputClass = "h-11 rounded-[10px] border border-line bg-bg px-3 text-[15px] text-ink";

/** Laisse entrer uniquement les membres actifs (liste blanche `members`). */
export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ kind: "loading" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  useEffect(() => watchAuth(setState), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      await signInWithEmail(email, password);
      setPassword("");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setMessage({
        tone: "error",
        text:
          code === "auth/too-many-requests"
            ? "Trop d'essais. Patientez quelques minutes ou réinitialisez votre mot de passe."
            : code === "auth/network-request-failed"
              ? "Connexion réseau indisponible."
              : "E-mail ou mot de passe incorrect."
      });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setMessage(null);
    if (!email.trim()) return setMessage({ tone: "error", text: "Saisissez d'abord votre e-mail." });
    try {
      await sendPasswordReset(email);
    } catch {
      /* même message dans tous les cas : on ne révèle pas si le compte existe */
    }
    setMessage({ tone: "info", text: "Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé." });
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
          <form onSubmit={submit} className="flex flex-col gap-3">
            <p className="mt-0 mb-1 text-muted">Connectez-vous une fois : la session reste mémorisée sur ce poste.</p>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              E-mail
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              Mot de passe
              <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </label>
            <Button type="submit" variant="primary" disabled={busy} className="mt-1 w-full">
              {busy ? "Connexion…" : "Se connecter"}
            </Button>
            <button type="button" onClick={() => void reset()} className="self-start text-sm font-medium text-link">
              Mot de passe oublié ?
            </button>
            {message && (
              <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "m-0 text-sm text-warn-ink" : "m-0 text-sm text-muted"}>
                {message.text}
              </p>
            )}
          </form>
        )}

        {state.kind === "notMember" && (
          <>
            <p className="mt-0 text-muted">
              Ce compte ({state.user.email}) n'a pas encore de profil dans Audit Lab. Transmettez cet identifiant à la personne qui gère le projet Firebase :
            </p>
            <p className="rounded-lg bg-surface-2 p-3 font-mono text-sm break-all select-all">{state.user.uid}</p>
            <Button variant="ghost" onClick={() => void signOutUser()}>
              <LogOut size={16} aria-hidden="true" /> Se déconnecter
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
