import clsx from "clsx";
import {
  Download, FlaskConical, LayoutDashboard, Lightbulb, Lock, LogOut, Map, Monitor, Moon, Plus, SlidersHorizontal, Sun
} from "lucide-react";
import type { ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { signOutUser } from "../data/auth";
import { useAppData } from "./data";
import { useOnline } from "./useOnline";
import { Avatar } from "../ui/primitives";
import { useSession } from "./session";
import { useTheme } from "./theme";

const NAV: { to: string; label: string; icon: ReactNode; end?: boolean }[] = [
  { to: "/", label: "Tableau de bord", icon: <LayoutDashboard size={18} />, end: true },
  { to: "/idees", label: "Mur d'idées", icon: <Lightbulb size={18} /> },
  { to: "/cartographie", label: "Cartographie", icon: <Map size={18} /> },
  { to: "/ecrans", label: "Écrans et navigation", icon: <Monitor size={18} /> },
  { to: "/parametres", label: "Paramètres", icon: <SlidersHorizontal size={18} /> },
  { to: "/exports", label: "Exports et sauvegarde", icon: <Download size={18} /> }
];

const NEXT: { label: string; version: string }[] = [
  { label: "Fonctionnalités", version: "V2" },
  { label: "Export complet (spécifications)", version: "V2" },
  { label: "Dépendances entre fonctionnalités", version: "V3" },
  { label: "Suivi du projet", version: "V3" }
];

export function Layout() {
  const { member } = useSession();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const online = useOnline();
  const { loadError } = useAppData();

  return (
    <div className="flex min-h-screen flex-wrap bg-bg text-ink">
      {/* Bandeau fixe sur ordinateur : seule la partie droite défile. Sur téléphone, il s'empile au-dessus. */}
      <nav aria-label="Navigation principale" className="flex max-w-full flex-[1_1_236px] flex-col gap-1 border-r border-line bg-sidebar px-3.5 py-5 min-[820px]:sticky min-[820px]:top-0 min-[820px]:h-screen min-[820px]:max-w-[280px] min-[820px]:self-start min-[820px]:overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-accent text-accent-ink">
            <FlaskConical size={18} aria-hidden="true" />
          </span>
          <div>
            <div className="text-[15px] font-bold tracking-tight">Audit Lab</div>
            <div className="text-xs text-muted">Atelier de conception</div>
          </div>
        </div>

        <button
          onClick={() => navigate("/idees?nouvelle=1")}
          className="mb-4 flex h-11 items-center justify-center gap-2 rounded-[11px] bg-accent font-semibold text-accent-ink hover:brightness-110"
        >
          <Plus size={18} aria-hidden="true" /> Proposer une idée
        </button>

        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              clsx(
                "flex h-10 items-center gap-2.5 rounded-[10px] px-2.5 no-underline",
                isActive ? "bg-nav-active font-semibold text-ink" : "font-medium text-muted hover:text-ink"
              )
            }
          >
            <span aria-hidden="true">{n.icon}</span>
            {n.label}
          </NavLink>
        ))}

        <div className="px-2.5 pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Prochaines versions</div>
        {NEXT.map((n) => (
          <div key={n.label} className="flex min-h-9 items-center gap-2.5 px-2.5 text-muted">
            <Lock size={15} aria-hidden="true" />
            <span className="flex-1">{n.label}</span>
            <span className="rounded-md border border-line px-1.5 text-[11px] font-semibold">{n.version}</span>
          </div>
        ))}

        <div className="min-h-6 flex-1" />

        <div className="flex items-center gap-2.5 rounded-xl bg-surface-2 p-3">
          <Avatar name={member.displayName} color={member.color} />
          <span className="flex-1 text-[13px] font-medium">{member.displayName}</span>
          <button onClick={() => void signOutUser()} aria-label="Se déconnecter" className="rounded-lg p-1.5 text-muted hover:text-ink">
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
        <button onClick={toggle} className="mt-2 flex h-10 items-center gap-2.5 rounded-[10px] border border-line px-2.5">
          {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          {theme === "dark" ? "Mode clair" : "Mode sombre"}
        </button>
        <div className="px-2.5 pt-2.5 text-[11px] text-muted">Aucune donnée d'audit réelle</div>
      </nav>

      <main className="min-w-0 flex-[999_1_560px] px-[clamp(16px,3vw,40px)] pt-7 pb-14">
        <div className="mx-auto max-w-[1240px]">
          {!online && (
            <p role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-[13px] dark:border-amber-800 dark:bg-amber-950/40">
              <strong>Hors connexion.</strong> Vos modifications sont gardées sur ce poste et seront envoyées dès le retour du réseau.
              Les actions qui demandent une vérification sur le serveur (création d'idée, initialisations) attendent la connexion.
            </p>
          )}
          {loadError && (
            <p role="alert" className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-[13px] text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
              <strong>La base n'a pas pu être lue entièrement.</strong> Par sécurité, évitez toute modification et rechargez la page.
              Si le problème persiste, vérifiez que les règles de sécurité Firestore sont bien publiées.
            </p>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
