import { useEffect, useState } from 'react';
import type { Api, Dataset, Run } from './types.js';
type Option = {
  id: string;
  title: string;
  registered: boolean;
};
// The catalogue displays registered metadata, never CSV rows.
export function Catalogue({ datasets }: { datasets: Dataset[] }) {
  return (
    <section>
      <h2>Dataset catalogue</h2>
      {!datasets.length && (
        <div className="panel">
          <p>No datasets are registered yet.</p>
        </div>
      )}
      <div className="dataset-grid">
        {datasets.map((d) => (
          <article className="panel dataset-card" key={d.id}>
            <h3>{d.title}</h3>
            <p className="dataset-version">
              {d.version === 'public-1' ? 'Public research dataset' : 'Synthetic test fixture'} ·
              Version {d.version}
            </p>
            {d.description && <p>{d.description}</p>}
            <dl className="dataset-meta">
              {d.coverage && (
                <div>
                  <dt>Coverage</dt>
                  <dd>{d.coverage}</dd>
                </div>
              )}
              {d.sourceUrl && (
                <div>
                  <dt>Source</dt>
                  <dd>
                    <a href={d.sourceUrl} target="_blank" rel="noreferrer">
                      {d.source ?? 'Original source'} ↗
                    </a>
                  </dd>
                </div>
              )}
              {d.licenseUrl && (
                <div>
                  <dt>Licence</dt>
                  <dd>
                    <a href={d.licenseUrl} target="_blank" rel="noreferrer">
                      {d.license ?? 'Licence terms'} ↗
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            <details>
              <summary>Dataset fingerprint (SHA-256)</summary>
              <code>{d.digest}</code>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}
/** Sender registers only preconfigured datasets. The API independently enforces the role. */
export function DatasetRegistration({
  api,
  run,
  refresh,
}: {
  api: Api;
  run: Run;
  refresh: () => Promise<void>;
}) {
  const [options, O] = useState<Option[]>([]),
    [busy, B] = useState(false);
  const load = async () => O(await api<Option[]>('dataset-registration'));
  useEffect(() => {
    void run(load)();
  }, []);
  return (
    <section className="panel">
      <h2>Register research datasets</h2>
      <p>Register available datasets. Existing versions cannot be overwritten.</p>
      <button disabled={busy} onClick={run(load)}>
        Refresh registration options
      </button>
      <div className="actions">
        {options.map((d) => (
          <button
            key={d.id}
            disabled={busy || d.registered}
            onClick={run(async () => {
              B(true);
              try {
                await api('dataset-registration', { id: d.id });
                await load();
                await refresh();
              } finally {
                B(false);
              }
            })}
          >
            {d.registered ? 'Registered: ' : 'Register: '}
            {d.title}
          </button>
        ))}
      </div>
    </section>
  );
}
