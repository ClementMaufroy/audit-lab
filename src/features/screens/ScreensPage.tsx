import { PageHeader, UpcomingLot } from "../../ui/primitives";

export function ScreensPage() {
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader title="Écrans et navigation" />
      <UpcomingLot lot="Lot 4 — Écrans et navigation">
        Arborescence des écrans du futur logiciel et gabarits communs.
      </UpcomingLot>
    </div>
  );
}
