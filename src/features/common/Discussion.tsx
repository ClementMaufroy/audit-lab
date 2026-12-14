import clsx from "clsx";
import { useEffect, useState, type FormEvent } from "react";
import { useAppData } from "../../app/data";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { addComment, deleteComment, editComment, subscribeComments, subscribeHistory, type DiscussionTarget } from "../../data/comments";
import { buildThreads } from "../../domain/ideas";
import type { Comment, HistoryEntry } from "../../domain/schemas";
import { formatRelative } from "../../ui/format";
import { Avatar, Button, ErrorText, fieldClass } from "../../ui/primitives";
import { describeChange } from "./historyLabels";

/** Commentaires et historique d'une idée ou d'une fonctionnalité. */
export function Discussion({ target }: { target: DiscussionTarget }) {
  const [tab, setTab] = useState<"comments" | "history">("comments");
  const [comments, setComments] = useState<Comment[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => subscribeComments(target.kind, target.id, setComments), [target.kind, target.id]);
  useEffect(() => subscribeHistory(target.kind, target.id, setHistory), [target.kind, target.id]);

  const tabClass = (on: boolean) =>
    clsx("-mb-px h-11 border-b-2 px-1.5 font-semibold", on ? "border-accent text-ink" : "border-transparent text-muted");

  return (
    <section className="rounded-2xl border border-line bg-surface px-5 pt-2 pb-5">
      <div role="tablist" aria-label="Discussion et historique" className="mb-4 flex gap-4 border-b border-line">
        <button role="tab" aria-selected={tab === "comments"} onClick={() => setTab("comments")} className={tabClass(tab === "comments")}>
          Commentaires ({target.commentCount})
        </button>
        <button role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")} className={tabClass(tab === "history")}>
          Historique ({history.length})
        </button>
      </div>
      {tab === "comments" ? <Comments target={target} comments={comments} /> : <History entries={history} kind={target.kind} />}
    </section>
  );
}

function Comments({ target, comments }: { target: DiscussionTarget; comments: Comment[] }) {
  const { uid } = useSession();
  const [draft, setDraft] = useState("");
  const { busy, error, run } = useAction();
  const threads = buildThreads(comments);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (await run(() => addComment({ uid }, target, draft, null))) setDraft("");
  };

  return (
    <div className="flex flex-col gap-5">
      {threads.map((t) => (
        <div key={t.comment.id} className="flex flex-col gap-3">
          <CommentItem target={target} comment={t.comment} canReply />
          {t.replies.length > 0 && (
            <div className="ml-11 flex flex-col gap-3 border-l-2 border-line pl-3.5">
              {t.replies.map((r) => <CommentItem key={r.id} target={target} comment={r} />)}
            </div>
          )}
        </div>
      ))}
      {threads.length === 0 && <p className="m-0 text-[13px] text-muted">Aucun commentaire pour l'instant. Lancez la discussion !</p>}

      <form onSubmit={submit} className="flex flex-col gap-2 border-t border-line pt-3.5">
        <label htmlFor="al-new-comment" className="text-[13px] font-semibold">Ajouter un commentaire</label>
        <textarea
          id="al-new-comment"
          rows={3}
          maxLength={5000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Une précision, une objection, un exemple vécu en mission…"
          className={`${fieldClass} resize-y py-2.5`}
        />
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" variant="primary" className="self-end" disabled={busy || !draft.trim()}>Publier le commentaire</Button>
      </form>
    </div>
  );
}

function CommentItem({ target, comment, canReply = false }: { target: DiscussionTarget; comment: Comment; canReply?: boolean }) {
  const { uid } = useSession();
  const { memberById } = useAppData();
  const author = memberById(comment.authorId);
  const mine = comment.authorId === uid;
  const [mode, setMode] = useState<"view" | "edit" | "reply" | "confirmDelete">("view");
  const [text, setText] = useState("");
  const { busy, error, run } = useAction();

  if (comment.deletedAt !== null) {
    return <p className="m-0 text-[13px] text-muted italic">Commentaire supprimé.</p>;
  }

  const saveEdit = async () => {
    if (!text.trim()) return;
    if (await run(() => editComment(comment, text))) setMode("view");
  };
  const sendReply = async () => {
    if (!text.trim()) return;
    if (await run(() => addComment({ uid }, target, text, comment.id))) setMode("view");
  };

  return (
    <div className="flex gap-3">
      <Avatar name={author?.displayName ?? "?"} color={author?.color ?? "#71717A"} size={32} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px]">
          <span className="font-semibold">{author?.displayName ?? "Membre"}</span>{" "}
          <span className="text-muted">· {formatRelative(comment.createdAt)}{comment.editedAt ? " · modifié" : ""}</span>
        </div>

        {mode === "edit" ? (
          <div className="mt-1.5 flex flex-col gap-2">
            <textarea aria-label="Modifier le commentaire" autoFocus rows={3} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} className={`${fieldClass} resize-y py-2`} />
            <div className="flex gap-2">
              <Button variant="primary" className="h-9" onClick={() => void saveEdit()} disabled={busy || !text.trim()}>Enregistrer</Button>
              <Button className="h-9" onClick={() => setMode("view")}>Annuler</Button>
            </div>
          </div>
        ) : (
          <p className="mt-0.5 mb-1 whitespace-pre-line">{comment.body}</p>
        )}

        {mode === "view" && (
          <div className="flex gap-3 text-[13px] font-medium">
            {canReply && <button onClick={() => { setText(""); setMode("reply"); }} className="text-link">Répondre</button>}
            {mine && <button onClick={() => { setText(comment.body); setMode("edit"); }} className="text-muted hover:text-ink">Modifier</button>}
            {mine && <button onClick={() => setMode("confirmDelete")} className="text-muted hover:text-ink">Supprimer</button>}
          </div>
        )}

        {mode === "confirmDelete" && (
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span>Supprimer ce commentaire ?</span>
            <Button className="h-8 px-3" onClick={() => void run(() => deleteComment({ uid }, target, comment))} disabled={busy}>Oui, supprimer</Button>
            <Button variant="ghost" className="h-8 px-3" onClick={() => setMode("view")}>Annuler</Button>
          </div>
        )}

        {mode === "reply" && (
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              aria-label="Votre réponse"
              autoFocus
              value={text}
              maxLength={5000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void sendReply()}
              placeholder="Votre réponse…"
              className={`${fieldClass} h-9 min-w-[200px] flex-1`}
            />
            <Button variant="primary" className="h-9" onClick={() => void sendReply()} disabled={busy || !text.trim()}>Envoyer</Button>
            <Button variant="ghost" className="h-9" onClick={() => setMode("view")}>Annuler</Button>
          </div>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </div>
  );
}

function History({ entries, kind }: { entries: HistoryEntry[]; kind: DiscussionTarget["kind"] }) {
  const { memberById, moduleById, auditSteps, screens } = useAppData();
  const names = (id: string) =>
    moduleById(id)?.name ?? auditSteps.find((s) => s.id === id)?.name ?? screens.find((s) => s.id === id)?.name ?? "élément supprimé";
  if (entries.length === 0) return <p className="m-0 text-[13px] text-muted">Aucune modification enregistrée.</p>;
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {entries.map((h) => {
        const who = memberById(h.by);
        const lines = h.changes.length ? h.changes.map((c) => describeChange(c, names, kind)) : [h.action === "création" ? (kind === "idea" ? "a créé l'idée" : "a créé la fonctionnalité") : h.action];
        return (
          <li key={h.id} className="flex gap-2.5 text-[13px]">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: who?.color ?? "#71717A" }} aria-hidden="true" />
            <div>
              <span className="font-semibold">{who?.displayName ?? "Membre"}</span>{" "}
              <span className="text-muted">· {formatRelative(h.at)}</span>
              <ul className="m-0 mt-0.5 list-none p-0">
                {lines.map((l, k) => <li key={k}>{l}</li>)}
              </ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
