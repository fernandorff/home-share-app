import { useEffect, type ReactNode } from "react";

/** The one header every (app) page uses (D3): h1 title, subtitle below it (sentence case, no final
 *  period), optional actions on the right that wrap below the title when they don't fit. */
export function PageHeader({
  title,
  subtitle,
  actions,
  tabTitle,
}: {
  title: ReactNode;
  /** The browser tab title when `title` is not plain text. */
  tabTitle?: string;
  subtitle: ReactNode;
  actions?: ReactNode;
}) {
  // Each page gets its own tab title (it was "Home Share" everywhere).
  useEffect(() => {
    const name = tabTitle ?? (typeof title === "string" ? title : undefined);
    if (name) document.title = `${name} · Home Share`;
  }, [title, tabTitle]);
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h1 tabIndex={-1} className="font-display text-2xl font-bold tracking-tight text-ink outline-none">{title}</h1>
        <p className="mt-1 text-pretty text-sm text-faint">{subtitle}</p>
      </div>
      {actions}
    </header>
  );
}
