import { Link } from "react-router-dom";
import { useAppData } from "../../../app/data";
import type { Idea } from "../../../domain/schemas";
import { ModuleChip, StatusBadge } from "../../../ui/badges";
import { CardFooter, DecisionTag } from "./IdeaCardParts";

export function GalleryView({ ideas }: { ideas: Idea[] }) {
  const { memberById, moduleById } = useAppData();
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5 p-0">
      {ideas.map((idea) => (
        <li key={idea.id}>
          <Link
            to={`/idees/${idea.id}`}
            className="flex h-full min-h-[200px] flex-col gap-2.5 rounded-2xl border border-line bg-surface p-4 text-ink no-underline transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <span className="flex items-center justify-between gap-2">
              <ModuleChip name={moduleById(idea.moduleId)?.name} color={moduleById(idea.moduleId)?.color} />
              <StatusBadge status={idea.status} />
            </span>
            <span className="text-[15px] leading-snug font-semibold">{idea.title}</span>
            {idea.description && <span className="line-clamp-2 text-[13px] text-muted">{idea.description}</span>}
            <span className="flex-1" />
            {idea.needsDecision && <DecisionTag />}
            <span className="border-t border-line pt-2.5">
              <CardFooter idea={idea} author={memberById(idea.createdBy)} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
