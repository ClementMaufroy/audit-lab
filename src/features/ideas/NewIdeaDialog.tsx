import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../../app/session";
import { useAction } from "../../app/useAction";
import { createIdea } from "../../data/ideas";
import { Button, ErrorText, Modal, fieldClass } from "../../ui/primitives";

export function NewIdeaDialog({ onClose }: { onClose: () => void }) {
  const { uid } = useSession();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const { busy, error, run } = useAction();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const out = { id: "" };
    const ok = await run(async () => {
      out.id = (await createIdea({ uid }, { title, description })).id;
    });
    if (ok && out.id) navigate(`/idees/${out.id}`);
  };

  return (
    <Modal title="Proposer une idée" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <p className="m-0 text-[13px] text-muted">Un titre suffit pour commencer. Le reste pourra être complété plus tard, à plusieurs.</p>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Titre de l'idée
          <input
            autoFocus
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. : Générer l'ordre de mission en un clic"
            className={`${fieldClass} h-11 text-[15px] font-normal`}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          <span>En quelques mots <span className="font-normal text-muted">(facultatif)</span></span>
          <textarea
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Qu'est-ce qui vous gêne aujourd'hui ? Qu'aimeriez-vous pouvoir faire ?"
            className={`${fieldClass} resize-y py-2.5 font-normal`}
          />
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="flex justify-end gap-2.5 pt-1.5">
          <Button type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy || !title.trim()}>
            {busy ? "Publication…" : "Publier l'idée"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
