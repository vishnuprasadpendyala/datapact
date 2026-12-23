import { useEffect, useState } from 'react';
import type { Api, Dataset, Run } from './types.js';
type Option = {
  id: string;
  title: string;
  registered: boolean;
};
// The catalogue displays registered metadata, never CSV rows.
export function Catalogue({ datasets }: {
  datasets: Dataset[];
}) {
  return <section>
    <h2>Catalogue</h2>
    {!datasets.length && <p>No datasets registered yet.</p>}
    <div className="dataset-grid">{datasets.map(d => <article className="panel dataset-card" key={d.id}>
      <h3>{d.title}</h3>
      {d.description && <p>{d.description}</p>}
      {d.coverage && <p>{d.coverage}</p>}
      {d.sourceUrl && <p>Source: <a href={d.sourceUrl} target="_blank" rel="noreferrer">{d.source}</a></p>}
      {d.licenseUrl && <p>Licence: <a href={d.licenseUrl} target="_blank" rel="noreferrer">{d.license}</a></p>}
      <p className="muted">{d.version === 'public-1' ? 'Public research dataset' : 'Synthetic test fixture'} · Version {d.version}</p><details><summary>Dataset fingerprint</summary><code>{d.digest}</code></details>
    </article>)}</div>
  </section>;
}
/** Sender registers only preconfigured datasets. The API independently enforces the role. */
export function DatasetRegistration({ api, run, refresh }: {
  api: Api;
  run: Run;
  refresh: () => Promise<void>;
}) {
  const [options, O] = useState<Option[]>([]), [busy, B] = useState(false);
  const load = async () => O(await api<Option[]>('dataset-registration'));
  useEffect(() => { void run(load)(); }, []);
  return <section className="panel">
    <h2>Register research datasets</h2>
    <p>Only the three prepared files may be registered. Existing dataset versions cannot be overwritten.</p>
    <button disabled={busy} onClick={run(load)}>Refresh registration options</button>
    <div className="actions">{options.map(d => <button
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
    >{d.registered ? 'Registered: ' : 'Register: '}{d.title}</button>)}</div>
  </section>;
}
