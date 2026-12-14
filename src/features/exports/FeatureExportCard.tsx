import { Check, Copy, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { useAppData } from "../../app/data";
import { buildFeatureExport } from "../../domain/featureExport";
import { FEATURE_STATUS_LABELS, isSpecified } from "../../domain/features";
import { Button, Card, fieldClass } from "../../ui/primitives";

/** Export complet pour Claude : un lot de fonctionnalités prêt à développer (V2). */
export function FeatureExportCard({ download }: { download: (name: string, content: string, type: string) => void }) {
  const data = useAppData();
  const live = data.features.filter((f) => f.deletedAt === null);
  const [selected, setSelected] = useState<string[]>(() => live.filter((f) => f.status === "ready").map((f) => f.id));
  const [copied, setCopied] = useState(false);
  const [generatedAt] = useState(() => Date.now());
  const markdown = useMemo(() => (selected.length ? buildFeatureExport(data, selected, generatedAt) : ""), [data, selected, generatedAt]);
  const toggle = (id: string) => setSelected((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const pick = (pred: (s: (typeof live)[number]["status"]) => boolean) => setSelected(live.filter((f) => pred(f.status)).map((f) => f.id));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3.5">
      <div>
        <h2 className="m-0 text-base font-semibold">Export complet pour Claude (fonctionnalités)</h2>
        <p className="mt-0.5 mb-0 text-[13px] text-muted">
          Sélectionnez un lot de fonctionnalités : l'export reprend le contexte, les besoins d'origine, les spécifications avec leur niveau de certitude,
          les données et leur source unique, les dépendances, les critères d'acceptation et l'ordre de développement conseillé.
        </p>
      </div>
      {live.length === 0 ? (
        <p className="m-0 text-[13px] text-muted">Aucune fonctionnalité pour l'instant.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-[13px]">
            <button onClick={() => pick((s) => s === "ready")} className="font-semibold text-link">Prêtes à développer</button>
            <span className="text-muted">·</span>
            <button onClick={() => pick(isSpecified)} className="font-semibold text-link">Toutes les spécifiées</button>
            <span className="text-muted">·</span>
            <button onClick={() => pick(() => true)} className="font-semibold text-link">Toutes</button>
            <span className="text-muted">·</span>
            <button onClick={() => setSelected([])} className="font-semibold text-link">Aucune</button>
          </div>
          <fieldset className="m-0 grid max-h-56 grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-1.5 overflow-auto border-0 p-0">
            <legend className="sr-only">Fonctionnalités à exporter</legend>
            {live.map((f) => (
              <label key={f.id} className="flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-[13px]">
                <input type="checkbox" checked={selected.includes(f.id)} onChange={() => toggle(f.id)} className="h-4 w-4 accent-[var(--al-accent)]" />
                <span className="min-w-0 flex-1 truncate">{f.ref} — {f.title}</span>
                <span className="text-xs text-muted">{FEATURE_STATUS_LABELS[f.status]}</span>
              </label>
            ))}
          </fieldset>
          {selected.length > 0 && (
            <>
              <textarea aria-label="Aperçu de l'export complet" readOnly value={markdown} rows={12} className={`${fieldClass} resize-y py-2.5 font-mono text-xs`} />
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => void copy()}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? "Copié" : "Copier"}</Button>
                <Button onClick={() => download(`audit-lab-lot-${new Date(generatedAt).toISOString().slice(0, 10)}.md`, markdown, "text/markdown;charset=utf-8")}>
                  <Download size={16} aria-hidden="true" /> Télécharger (.md)
                </Button>
                <span className="self-center text-xs text-muted">{selected.length} fonctionnalité(s) · {markdown.length.toLocaleString("fr-FR")} caractères</span>
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}
