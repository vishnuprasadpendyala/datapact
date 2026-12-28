import { useEffect, useRef, useState } from 'react';
import type { Api, Application } from './types.js';

type Page = {
  dataset: string;
  version: string;
  offset: number;
  columns: string[];
  rows: string[][];
  nextOffset: number | null;
};

/** Displays one server-authorised page; never treats a prior response as a reusable grant. */
export function DatasetViewer({ application, api }: { application: Application; api: Api }) {
  const [page, setPage] = useState<Page | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const sequence = useRef(0);
  let expiry = 0;
  try {
    const value = JSON.parse(application.binding ?? 'null')?.expiry;
    if (Number.isSafeInteger(value)) expiry = value;
  } catch {
    /* Invalid binding cannot enable viewing. */
  }
  const clear = () => {
    sequence.current++;
    setPage(null);
    setBusy(false);
  };
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const remaining = expiry * 1000 - Date.now();
      if (remaining <= 0) {
        clear();
        setMessage('Agreement expiry reached; future requests require a valid agreement.');
      } else {
        timer = setTimeout(check, Math.min(2147483647, remaining));
      }
    };
    timer = setTimeout(check, 0);
    return () => {
      clearTimeout(timer);
      sequence.current++;
    };
  }, [expiry]);

  async function load(offset: number) {
    const current = ++sequence.current;
    setPage(null);
    setMessage('');
    setBusy(true);
    try {
      const path = `datasets/${encodeURIComponent(application.dataset)}/agreements/${encodeURIComponent(application.id)}/rows?offset=${offset}`;
      const result = await api<Page>(path);
      if (current !== sequence.current) return;
      if (
        Date.now() >= expiry * 1000 ||
        result.dataset !== application.dataset ||
        result.offset !== offset
      ) {
        throw Error('Response no longer eligible for display');
      }
      setPage(result);
    } catch (error) {
      if (current === sequence.current)
        setMessage(
          error instanceof Error && error.message === 'Request denied: 503'
            ? 'Blockchain verification temporarily unavailable (HTTP 503). No page is displayed.'
            : 'Dataset access denied or unavailable. No page is displayed.'
        );
    } finally {
      if (current === sequence.current) setBusy(false);
    }
  }

  return (
    <section aria-label="Protected dataset viewer" aria-busy={busy}>
      <h3>Protected read-only dataset</h3>
      <p>
        Every page requires fresh permission. Read-only viewing cannot prevent copying or
        screenshots.
      </p>
      <button disabled={busy || Date.now() >= expiry * 1000} onClick={() => void load(0)}>
        View first page
      </button>{' '}
      <button
        onClick={() => {
          clear();
          setMessage('');
        }}
      >
        Clear view
      </button>
      {message && <p role="status">{message}</p>}
      {page && (
        <>
          <p>
            Dataset {page.dataset}, version {page.version}; {page.rows.length} rows from offset{' '}
            {page.offset}.
          </p>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Dataset rows">
            <table>
              <thead>
                <tr>
                  {page.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row, index) => (
                  <tr key={page.offset + index}>
                    {row.map((cell, i) => (
                      <td key={i}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            disabled={busy || page.offset === 0}
            onClick={() => void load(Math.max(0, page.offset - 20))}
          >
            Previous
          </button>{' '}
          <button
            disabled={busy || page.nextOffset === null}
            onClick={() => {
              if (page.nextOffset !== null) void load(page.nextOffset);
            }}
          >
            Next
          </button>
        </>
      )}
    </section>
  );
}
