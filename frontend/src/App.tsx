import { useEffect, useRef, useState } from 'react';
import { Catalogue, DatasetRegistration } from './Catalogue.js';
import { useAuthentication } from './useAuthentication.js';
import type { Dataset, Session, Api, Run, Application } from './types.js';
import { ApplicationForm, ApplicationList } from './Governance.js';
import { AgreementPanel } from './Agreements.js';
import { DatasetViewer } from './DatasetViewer.js';

function Dashboard({ session, api, assertSession }: {
  session: Session;
  api: Api;
  assertSession: (s: Session) => void;
}) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [message, setMessage] = useState('');
  const [applications, setApplications] = useState<Application[]>([]);
  const [offset, setOffset] = useState(0);
  const seq = useRef(0);
  const run: Run = work => async () => {
    try { setMessage(''); await work(); }
    catch (error) { setMessage(String(error)); }
  };
  const refresh = async (page = 0) => {
    const n = ++seq.current;
    const [d, a] = await Promise.all([
      api<Dataset[]>('datasets'), api<Application[]>('applications?offset=' + page),
    ]);
    if (n === seq.current) { setDatasets(d); setApplications(a); setOffset(page); }
  };
  useEffect(() => {
    void run(() => refresh())();
    return () => { seq.current++; };
  }, []);
  return <>
    <p>{session.role} | {session.wallet}</p>
    <p role="status">{message}</p>
    <button onClick={run(() => refresh())}>Refresh</button>
    <Catalogue datasets={datasets} />
    {session.role === 'sender' && <DatasetRegistration api={api} run={run} refresh={() => refresh()} />}
    {session.role === 'receiver' && <ApplicationForm datasets={datasets} api={api} refresh={() => refresh()} run={run} />}
    <h2>Applications</h2>
    <p>Page {Math.floor(offset / 20) + 1} | Up to 20 applications per page</p>
    <button disabled={offset === 0} onClick={run(() => refresh(Math.max(0, offset - 20)))}>Previous</button>{' '}
    <button disabled={applications.length < 20} onClick={run(() => refresh(offset + 20))}>Next</button>
    <ApplicationList applications={applications} session={session} api={api} refresh={() => refresh(offset)} run={run}>
      {a => (a.status === 'approved' || a.status === 'withdrawn') && (
        <div key={`${a.id}:${a.status}:${a.binding}`}>
          <AgreementPanel application={a} session={session} api={api} assertSession={assertSession} refresh={() => refresh(offset)} />
          {session.role === 'receiver' && a.status === 'approved' && <DatasetViewer application={a} api={api} />}
        </div>
      )}
    </ApplicationList>
  </>;
}

export function App() {
  const auth = useAuthentication();
  return <main className="datapact-dashboard" style={{ maxWidth: 1100, margin: '32px auto', fontFamily: 'system-ui', padding: '0 16px' }}>
    <h1>DataPact</h1>
    <p>Synthetic research data | controlled read-only access</p>
    <button onClick={() => void auth.login('sender')} disabled={auth.busy || !!auth.session}>Authenticate as Sender</button>{' '}
    <button onClick={() => void auth.login('receiver')} disabled={auth.busy || !!auth.session}>Authenticate as Receiver</button>{' '}
    <button onClick={auth.clear} disabled={!auth.session && !auth.busy}>Sign out / cancel</button>
    <p role="status">{auth.message}</p>
    {auth.session && <Dashboard key={auth.session.token} session={auth.session} api={auth.apiFor(auth.session)} assertSession={auth.assertSession} />}
  </main>;
}
