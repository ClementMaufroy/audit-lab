import { PageHeader, UpcomingLot } from "../../ui/primitives";

export function MapPage() {
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader title="Cartographie fonctionnelle" />
      <UpcomingLot lot="Lot 3 — Structure">
        Modules par étape, fiches modules et flux de données calculés à partir des objets métier.
      </UpcomingLot>
    </div>
  );
}
