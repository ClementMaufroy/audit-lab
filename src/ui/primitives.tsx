/**
 * Composants visuels de base, réutilisés par tous les espaces.
 * Toute nouvelle brique d'interface commune vient ici, jamais dans un espace.
 */
import clsx from "clsx";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

export function Button({
  variant = "secondary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={clsx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:opacity-45",
        variant === "primary" && "bg-accent text-accent-ink hover:brightness-110",
        variant === "secondary" && "border border-line bg-surface text-ink hover:bg-surface-2",
        variant === "ghost" && "bg-transparent text-muted hover:text-ink",
        className
      )}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={clsx("rounded-2xl border border-line bg-surface p-5", className)}>{children}</section>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="m-0 text-[26px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Avatar({ name, color, size = 28 }: { name: string; color: string; size?: number }) {
  const initials = name.split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.38) }}
    >
      {initials}
    </span>
  );
}

/** Encart provisoire pour un espace dont le lot n'est pas encore livré. */
export function UpcomingLot({ lot, children }: { lot: string; children: ReactNode }) {
  return (
    <Card className="border-dashed">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{lot}</div>
      <p className="mt-1.5 mb-0 text-[15px]">{children}</p>
    </Card>
  );
}

export const fieldClass =
  "rounded-[10px] border border-line bg-surface px-3 text-[14px] text-ink placeholder:text-muted focus:outline-2 focus:outline-accent";

/** Fenêtre modale accessible : Échap ferme, le titre nomme la fenêtre. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="al-modal-title"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className="al-fade flex w-full max-w-[560px] flex-col gap-3.5 rounded-[20px] bg-surface p-6 text-ink shadow-2xl"
      >
        <h2 id="al-modal-title" className="m-0 text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Message d'erreur ou de refus : il se rend visible à l'écran dès qu'il apparaît ou change. */
export function ErrorText({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [children]);
  return <p ref={ref} role="alert" className="m-0 text-sm font-medium text-warn-ink">{children}</p>;
}

/**
 * Champ texte enregistré à la sortie du champ (ou sur Entrée), seulement s'il a changé.
 * Évite une écriture à chaque frappe.
 */
export function InlineInput({
  value, onCommit, label, maxLength, className, placeholder
}: { value: string; onCommit: (v: string) => void; label: string; maxLength: number; className?: string; placeholder?: string }) {
  return (
    <input
      key={value}
      aria-label={label}
      defaultValue={value}
      maxLength={maxLength}
      placeholder={placeholder}
      onBlur={(e) => {
        const v = e.target.value.trim();
        if (!v && !placeholder) e.target.value = value;
        else if (v !== value) onCommit(v);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          e.currentTarget.value = value;
          e.currentTarget.blur();
        }
      }}
      className={clsx(fieldClass, "h-9", className)}
    />
  );
}

export function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-line bg-surface text-muted hover:text-ink disabled:opacity-40"
    >
      {children}
    </button>
  );
}
