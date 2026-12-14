import { useCallback, useState } from "react";
import { isUserFacing } from "../data/errors";

/** Lance une écriture et expose son état (en cours / erreur) pour l'afficher à l'écran. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (fn: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      console.error(e);
      setError(isUserFacing(e) ? e.message : "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez.");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}
