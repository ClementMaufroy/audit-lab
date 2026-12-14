import { useSession } from "../../app/session";
import { PageHeader, UpcomingLot } from "../../ui/primitives";

export function DashboardPage() {
  const { member } = useSession();
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader title={`Bonjour ${member.displayName}`} subtitle="Voici où en est la conception de votre futur logiciel d'audit." />
      <UpcomingLot lot="Lot 5 — Accueil et sécurité des données">
        Indicateurs, idées à arbitrer, dernières contributions et activité de l'équipe s'afficheront ici.
      </UpcomingLot>
    </div>
  );
}
