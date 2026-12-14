import type { ReactNode } from "react";
import type { TemplateKind } from "../../domain/schemas";

const block = "rounded-md bg-surface-2";
const box = "rounded-md border border-line bg-surface";

/** Schéma simplifié d'un gabarit : donne l'idée de la mise en page, pas le rendu final. */
export function TemplatePreview({ kind, tabs }: { kind: TemplateKind | null; tabs: string[] }) {
  return (
    <div role="img" aria-label={`Schéma du gabarit${kind ? "" : " (aucun)"}`} className="flex min-h-[170px] flex-col gap-2 rounded-xl border border-line bg-bg p-3">
      {kind === null && <Center>Aucun gabarit</Center>}
      {kind === "page" && (
        <Center>
          <div className={`${box} flex w-44 flex-col gap-2 p-3.5`}>
            <div className={`${block} h-2.5 w-3/5`} />
            <div className={`${block} h-6`} />
            <div className="h-6 rounded-md bg-accent" />
          </div>
        </Center>
      )}
      {kind === "list" && (
        <>
          <div className="flex gap-1.5"><div className={`${block} h-6 flex-1`} /><div className={`${block} h-6 w-16`} /></div>
          <div className="text-[11px] font-bold">▾ Groupe (ex. 2026)</div>
          <div className="flex flex-col gap-1.5 pl-3.5">
            <div className="text-[11px] text-muted">▾ Sous-groupe (ex. En cours)</div>
            <div className={`${box} ml-3 h-4`} />
            <div className={`${box} ml-3 h-4`} />
            <div className="text-[11px] text-muted">▸ Sous-groupe (ex. Terminées)</div>
          </div>
          <div className="text-[11px] font-bold text-muted">▸ Groupe (ex. 2025)</div>
        </>
      )}
      {kind === "sheet" && (
        <>
          <div className={`${block} h-7`} />
          <div className="flex flex-1 gap-2">
            <div className="flex flex-[2_1_0] flex-col gap-1.5"><div className={`${box} h-10`} /><div className={`${box} h-10`} /></div>
            <div className={`${block} flex-1`} />
          </div>
        </>
      )}
      {kind === "frame" && (
        <>
          <div className="h-8 rounded-md bg-accent-soft" />
          <div className="flex flex-wrap gap-1">
            {(tabs.length ? tabs : ["Onglet 1", "Onglet 2", "Onglet 3"]).map((t, k) => (
              <span key={`${t}-${k}`} className={`${box} px-2 py-0.5 text-[10px] font-semibold`}>{t}</span>
            ))}
          </div>
          <Center dashed>Contenu de l'onglet (écran enfant)</Center>
        </>
      )}
      {kind === "dashboard" && (
        <>
          <div className="grid grid-cols-3 gap-1.5"><div className={`${block} h-8`} /><div className={`${block} h-8`} /><div className={`${block} h-8`} /></div>
          <div className="grid flex-1 grid-cols-2 gap-1.5"><div className={`${block} min-h-16`} /><div className={`${block} min-h-16`} /></div>
        </>
      )}
      {kind === "form" && (
        <>
          <div className={`${block} h-2.5 w-1/3`} />
          <div className={`${box} h-6`} />
          <div className={`${block} h-2.5 w-1/3`} />
          <div className={`${box} h-6`} />
          <div className="h-6 w-24 self-end rounded-md bg-accent" />
        </>
      )}
    </div>
  );
}

function Center({ children, dashed = false }: { children: ReactNode; dashed?: boolean }) {
  return (
    <div className={`flex flex-1 items-center justify-center text-[11px] text-muted ${dashed ? "min-h-16 rounded-md border border-dashed border-line" : ""}`}>
      {children}
    </div>
  );
}
