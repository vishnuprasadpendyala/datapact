import { useState } from 'react';
import type { Api } from './types.js';

type Evidence = {
  status: string;
  decisions: { decision: string; reviewed_at: number }[];
  releases: {
    dataset: string;
    version: string;
    offset: number;
    row_count: number;
    released_at: number;
  }[];
  totals: { pages: number; rows: number };
  offset: number;
};

/** Read institutional evidence only when explicitly requested. No terms or rows are returned. */
export function AgreementEvidence({ api, id }: { api: Api; id: string }) {
  const [data, setData] = useState<Evidence | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load(offset: number) {
    setBusy(true);
    setData(null);
    setError('');
    try {
      setData(await api<Evidence>('applications/' + id + '/evidence?offset=' + offset));
    } catch {
      setError('Institutional evidence could not be retrieved.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="dp-recorded" aria-busy={busy}>
      <h4>Institutional agreement evidence</h4>
      <p>
        Review decisions and page-release metadata. These records are maintained by the institution;
        they are not immutable blockchain events or proof of actual reading.
      </p>
      <button disabled={busy} onClick={() => void load(0)}>
        Load agreement evidence
      </button>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <p>
            <strong>{data.status}</strong> · {data.totals.pages} recorded page releases ·{' '}
            {data.totals.rows} cumulative row disclosures (including repeats).
          </p>
          <h4>Review decisions</h4>
          {!data.decisions.length && <p>No decisions on this page.</p>}
          <ul>
            {data.decisions.map((r, i) => (
              <li key={i}>
                {r.decision} · {new Date(r.reviewed_at * 1000).toISOString()}
              </li>
            ))}
          </ul>
          <h4>Page releases</h4>
          {!data.releases.length ? (
            <p>No releases on this page.</p>
          ) : (
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Page release records"
            >
              <table>
                <thead>
                  <tr>
                    <th>Dataset/version</th>
                    <th>Offset</th>
                    <th>Rows</th>
                    <th>Time (UTC)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.releases.map((r, i) => (
                    <tr key={i}>
                      <td>
                        {r.dataset} · {r.version}
                      </td>
                      <td>{r.offset}</td>
                      <td>{r.row_count}</td>
                      <td>{new Date(r.released_at * 1000).toISOString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="actions">
            <button
              disabled={busy || data.offset === 0}
              onClick={() => void load(Math.max(0, data.offset - 20))}
            >
              Previous
            </button>
            <span>Page {Math.floor(data.offset / 20) + 1}</span>
            <button
              disabled={
                busy ||
                (data.decisions.length < 20 &&
                  data.offset + data.releases.length >= data.totals.pages)
              }
              onClick={() => void load(data.offset + 20)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
