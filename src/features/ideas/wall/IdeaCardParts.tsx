import { Flag, Heart, MessageCircle } from "lucide-react";
import type { Idea, Member } from "../../../domain/schemas";
import { PriorityLabel } from "../../../ui/badges";
import { Avatar } from "../../../ui/primitives";

export function DecisionTag() {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-warn-bg px-2 py-0.5 text-xs font-semibold text-warn-ink">
      <Flag size={12} aria-hidden="true" /> Arbitrage requis
    </span>
  );
}

export function CardFooter({ idea, author, compact = false }: { idea: Idea; author: Member | undefined; compact?: boolean }) {
  const supports = Object.keys(idea.reactions).length;
  return (
    <span className="flex w-full items-center gap-2.5 text-xs">
      <Avatar name={author?.displayName ?? "?"} color={author?.color ?? "#71717A"} size={compact ? 22 : 24} />
      {!compact && <span className="text-muted">{author?.displayName ?? "—"}</span>}
      <span className="ml-auto"><PriorityLabel priority={idea.priority} /></span>
      <span className="flex items-center gap-1 text-muted" aria-label={`${idea.commentCount} commentaire(s)`}>
        <MessageCircle size={13} aria-hidden="true" />{idea.commentCount}
      </span>
      {!compact && (
        <span className="flex items-center gap-1 text-muted" aria-label={`${supports} soutien(s)`}>
          <Heart size={13} aria-hidden="true" />{supports}
        </span>
      )}
    </span>
  );
}
