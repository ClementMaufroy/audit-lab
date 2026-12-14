import { PageHeader, UpcomingLot } from "../../ui/primitives";

export function SettingsPage() {
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader title="Paramètres" />
      <UpcomingLot lot="Lot 3 — Structure">
        Modules, étapes de la cartographie, étapes d'audit, mots-clés et objets métier.
      </UpcomingLot>
    </div>
  );
}
