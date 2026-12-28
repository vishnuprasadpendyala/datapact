import type { ReactNode } from 'react';

/** Shared presentation for bounded, server-paginated records. */
export function RecordsPanel({
  description,
  busy,
  error,
  onRefresh,
  offset,
  count,
  onPage,
  children,
}: {
  description: string;
  busy: boolean;
  error: string;
  onRefresh: () => void;
  offset: number;
  count: number;
  onPage: (offset: number) => void;
  children: ReactNode;
}) {
  return (
    <section className="panel records-panel" aria-label="Records" aria-busy={busy}>
      <div className="records-toolbar">
        <p className="muted">{description}</p>
        <button type="button" className="records-control" disabled={busy} onClick={onRefresh}>
          <span aria-hidden="true">↻</span> Refresh
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && (
        <p role="status" className="muted">
          Loading records…
        </p>
      )}
      {children}
      <nav className="records-pagination" aria-label="Records pagination">
        <span className="muted">
          {busy || error
            ? 'Up to 20 records per page'
            : `${count} record${count === 1 ? '' : 's'} on this page · Up to 20 per page`}
        </span>
        <div className="records-page-controls">
          <button
            type="button"
            className="records-control"
            aria-label="Previous page"
            title="Previous page"
            disabled={busy || offset === 0}
            onClick={() => onPage(Math.max(0, offset - 20))}
          >
            ‹
          </button>
          <span className="records-page-number">Page {Math.floor(offset / 20) + 1}</span>
          <button
            type="button"
            className="records-control"
            aria-label="Next page"
            title="Next page"
            disabled={busy || count < 20}
            onClick={() => onPage(offset + 20)}
          >
            ›
          </button>
        </div>
      </nav>
    </section>
  );
}

export function RecordsEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className="records-empty" role="status">
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
