/** Erreur dont le message est destiné à l'utilisateur (affiché tel quel à l'écran). */
export class UserFacingError extends Error {
  readonly userFacing = true;
}

export function isUserFacing(e: unknown): e is UserFacingError {
  return typeof e === "object" && e !== null && (e as { userFacing?: boolean }).userFacing === true;
}
