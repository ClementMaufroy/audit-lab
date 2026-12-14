import { memberSchema, type Member } from "../domain/schemas";
import { COLLECTIONS, subscribeCollection } from "./store";

export function subscribeMembers(cb: (members: Member[]) => void, onError?: (e: Error) => void): () => void {
  return subscribeCollection(COLLECTIONS.members, memberSchema, cb, onError);
}
