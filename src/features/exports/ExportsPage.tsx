import { Check, Copy, Download, FileJson, ShieldCheck } from "lucide-react";
import { useMemo, useState, type ChangeEvent } from "react";
import { useAppData } from "../../app/data";
import { useAction } from "../../app/useAction";
import { exportAllData } from "../../data/backup";
import { backupFileName, backupSchema, summarizeBackup } from "../../domain/backupFormat";
import { DEFAULT_EXPORT_STATUSES, buildMarkdownExport, type ExportOptions } from "../../domain/markdownExport";
import { IDEA_STATUSES, type IdeaStatus } from "../../domain/schemas";
import { IDEA_STATUS_LABELS } from "../../domain/workflows";
import { formatDate } from "../../ui/format";
import { Button, Card, ErrorText, PageHeader, fieldClass } from "../../ui/primitives";
import { FeatureExportCard } from "./FeatureExportCard";
import { ProjectContextCard } from "./ProjectContextCard";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportsPage() {
  return (
    <div className="al-fade flex flex-col gap-4">
      <PageHeader title="Exports et sauvegarde" subtitle="Travailler la conception avec Claude, et garder une copie complète de vos données." />
      <ProjectContextCard />
      <FeatureExportCard download={download} />
      <MarkdownExport />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(360px,1fr))] items-start gap-4">
        <JsonBackup />
        <BackupPolicy />
      </div>
    </div>
  );
}

const SECTION_LABELS: [keyof ExportOptions["sections"], string][] = [
  ["structure", "Étapes et modules"],
  ["objects", "Objets métier et flux"],
  ["screens", "Écrans et navigation"],
  ["ideas", "Idées et arbitrages"]
];

function MarkdownExport() {
  const data = useAppData();
  const [statuses, setStatuses] = useState<IdeaStatus[]>(DEFAULT_EXPORT_STATUSES);
  const [moduleId, setModuleId] = useState("");
  const [sections, setSections] = useState<ExportOptions["sections"]>({ structure: true, objects: true, screens: true, ideas: true });
  const [copied, setCopied] = useState(false);
  const [generatedAt] = useState(() => Date.now());

  const markdown = useMemo(
    () =>
      buildMarkdownExport(
        { ...data, memberName: (uid) => data.memberById(uid)?.displayName ?? "un membre" },
        { statuses, moduleId, sections, generatedAt }
      ),
    [data, statuses, moduleId, sections, generatedAt]
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };
  const toggleStatus = (s: IdeaStatus) => setStatuses((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s]));

  return (
    <Card className="flex flex-col gap-3.5">
      <div>
        <h2 className="m-0 text-base font-semibold">Export de la conception (idées, structure, écrans)</h2>
        <p className="mt-0.5 mb-0 text-[13px] text-muted">
          Un document prêt à coller dans Claude : contexte, structure, règles de source unique, écrans, idées marquées [VALIDÉ], [HYPOTHÈSE] ou [À ARBITRER].
        </p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 text-xs font-semibold text-muted">Parties incluses</legend>
          {SECTION_LABELS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={sections[k]} onChange={(e) => setSections({ ...sections, [k]: e.target.checked })} className="h-4 w-4 accent-[var(--al-accent)]" />
              {label}
            </label>
          ))}
        </fieldset>
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0" disabled={!sections.ideas}>
          <legend className="mb-1.5 text-xs font-semibold text-muted">Idées : statuts inclus</legend>
          {IDEA_STATUSES.map((s) => (
            <label key={s} className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={statuses.includes(s)} onChange={() => toggleStatus(s)} className="h-4 w-4 accent-[var(--al-accent)]" />
              {IDEA_STATUS_LABELS[s]}
            </label>
          ))}
        </fieldset>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-muted">
          Idées : module
          <select value={moduleId} disabled={!sections.ideas} onChange={(e) => setModuleId(e.target.value)} className={`${fieldClass} h-10 text-[14px] font-normal text-ink`}>
            <option value="">Tous les modules</option>
            {data.modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            <option value="none">Non classées</option>
          </select>
        </label>
      </div>
      <textarea aria-label="Aperçu de l'export Markdown" readOnly value={markdown} rows={14} className={`${fieldClass} resize-y py-2.5 font-mono text-xs`} />
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => void copy()}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? "Copié" : "Copier"}
        </Button>
        <Button onClick={() => download(`audit-lab-export-${new Date(generatedAt).toISOString().slice(0, 10)}.md`, markdown, "text/markdown;charset=utf-8")}>
          <Download size={16} aria-hidden="true" /> Télécharger (.md)
        </Button>
        <span className="self-center text-xs text-muted">{markdown.length.toLocaleString("fr-FR")} caractères</span>
      </div>
      <p role="status" className="sr-only">{copied ? "Export copié dans le presse-papiers." : ""}</p>
    </Card>
  );
}

function JsonBackup() {
  const { busy, error, setError, run } = useAction();
  const [summary, setSummary] = useState<{ name: string; date: number; rows: { collection: string; count: number }[] } | null>(null);

  const exportNow = () =>
    void run(async () => {
      const backup = await exportAllData();
      download(backupFileName(backup.exportedAt), JSON.stringify(backup, null, 2), "application/json");
      setSummary({ name: "Export téléchargé", date: backup.exportedAt, rows: summarizeBackup(backup) });
    });

  const check = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const parsed = backupSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) return setError("Ce fichier n'est pas une sauvegarde Audit Lab valide.");
      setSummary({ name: file.name, date: parsed.data.exportedAt, rows: summarizeBackup(parsed.data) });
    } catch {
      setError("Fichier illisible : ce n'est pas un JSON valide.");
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <FileJson size={18} aria-hidden="true" />
        <h2 className="m-0 text-base font-semibold">Sauvegarde complète (JSON)</h2>
      </div>
      <p className="m-0 text-[13px] text-muted">Toutes les données : idées, commentaires, historiques, structure, écrans, activité. À conserver en lieu sûr.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={exportNow} disabled={busy}><Download size={16} aria-hidden="true" /> {busy ? "Export en cours…" : "Télécharger une sauvegarde"}</Button>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold hover:bg-surface-2">
          Vérifier un fichier
          <input type="file" accept="application/json,.json" onChange={(e) => void check(e)} className="sr-only" />
        </label>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      {summary && (
        <div className="rounded-xl bg-surface-2 p-3 text-[13px]">
          <div className="font-semibold">{summary.name}</div>
          <div className="mb-2 text-muted">Sauvegarde du {formatDate(summary.date)}</div>
          <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-0.5 p-0">
            {summary.rows.map((r) => <li key={r.collection} className="flex justify-between"><span className="text-muted">{r.collection}</span><span className="font-semibold">{r.count}</span></li>)}
          </ul>
        </div>
      )}
    </Card>
  );
}

function BackupPolicy() {
  return (
    <Card className="flex flex-col gap-2.5 border-dashed bg-surface-2">
      <div className="flex items-center gap-2">
        <ShieldCheck size={18} aria-hidden="true" />
        <h2 className="m-0 text-base font-semibold">Vos données sont protégées à trois niveaux</h2>
      </div>
      <ol className="m-0 flex flex-col gap-1.5 pl-5 text-[13px]">
        <li><strong>Corbeille et historique</strong> : toute erreur se corrige depuis la fiche, sans restauration.</li>
        <li><strong>Sauvegarde manuelle</strong> : le bouton ci-contre, à tout moment.</li>
        <li><strong>Sauvegarde automatique chaque lundi</strong>, chiffrée, conservée 90 jours dans GitHub. La restauration se lance depuis GitHub (voir la documentation du dépôt).</li>
      </ol>
    </Card>
  );
}
