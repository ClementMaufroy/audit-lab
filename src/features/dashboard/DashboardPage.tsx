import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../../app/session";
import { Button, PageHeader, UpcomingLot } from "../../ui/primitives";

export function DashboardPage() {
  const { member } = useSession();
  const navigate = useNavigate();
  return (
    <div className="al-fade flex flex-col gap-5">
      <PageHeader
        title={`Bonjour ${member.displayName}`}
        subtitle="Voici où en est la conception de votre futur logiciel d'audit."
        actions={
          <Button variant="primary" className="h-[52px] px-6 text-base shadow-lg" onClick={() => navigate("/idees?nouvelle=1")}>
            <Plus size={20} aria-hidden="true" /> Proposer une idée
          </Button>
        }
      />
      <UpcomingLot lot="Lot 5 — Accueil et sécurité des données">
        Indicateurs, idées à arbitrer, dernières contributions et activité de l'équipe s'afficheront ici.
      </UpcomingLot>
    </div>
  );
}
