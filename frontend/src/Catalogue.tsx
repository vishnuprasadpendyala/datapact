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
    {datasets.map(d => <article key={d.id}>
      <h3>{d.title}</h3>
      {d.description && <p>{d.description}</p>}
      {d.coverage && <p>{d.coverage}</p>}
      {d.sourceUrl && <p>Source: <a href={d.sourceUrl} target="_blank" rel="noreferrer">{d.source}</a></p>}
      {d.licenseUrl && <p>Licence: <a href={d.licenseUrl} target="_blank" rel="noreferrer">{d.license}</a></p>}
      <p>Version {d.version} · SHA-256 <span style={{ overflowWrap: 'anywhere' }}>{d.digest}</span></p>
    </article>)}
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
  return <section>
    <h2>Register research datasets</h2>
    <p>Only the three prepared files may be registered. Existing dataset versions cannot be overwritten.</p>
    <button disabled={busy} onClick={run(load)}>Refresh registration options</button>
    {options.map(d => <button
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
    >{d.registered ? 'Registered: ' : 'Register: '}{d.title}</button>)}
  </section>;
}
