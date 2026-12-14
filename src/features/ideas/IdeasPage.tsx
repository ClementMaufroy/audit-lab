import { PageHeader, UpcomingLot } from "../../ui/primitives";

export function IdeasPage() {
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader title="Mur d'idées" />
      <UpcomingLot lot="Lots 1 et 2 — Idées et mur">
        Création rapide, fiches complètes, commentaires, puis galerie, Kanban, tableau, recherche et filtres.
      </UpcomingLot>
    </div>
  );
}
