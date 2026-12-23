import { useEffect, useRef, useState } from 'react';
import { Catalogue, DatasetRegistration } from './Catalogue.js';
import { useAuthentication } from './useAuthentication.js';
import type { Dataset, Session, Api, Run, Application } from './types.js';
import { ApplicationForm, ApplicationList } from './Governance.js';
import { AgreementPanel } from './Agreements.js';
import { DatasetViewer } from './DatasetViewer.js';
import { Link, NavigationProvider, useNavigation } from './navigation.js';
import { Home, About, Research, Help, Support } from './PublicPages.js';
import { Overview, Releases, ContractOverview } from './Admin.js';
import './site.css';

function Workspace({ session, api, assertSession, mode }: {
  session: Session; api: Api; assertSession: (s: Session) => void;
  mode: 'repository' | 'applications' | 'reviews' | 'agreements';
}) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [message, setMessage] = useState('');
  const [applications, setApplications] = useState<Application[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const run: Run = work => async () => {
    try { setMessage(''); await work(); }
    catch (error) { setMessage(String(error)); }
  };
  const refresh = async (page = 0) => {
    const n = ++seq.current;
    setLoading(true);
    try {
      const [d, a] = await Promise.all([
        api<Dataset[]>('datasets'),
        mode === 'repository' ? Promise.resolve([] as Application[]) :
          api<Application[]>('applications?offset=' + page + (mode === 'agreements' && session.role === 'sender' ? '&view=agreements' : '')),
      ]);
      if (n === seq.current) { setDatasets(d); setApplications(a); setOffset(page); }
    } finally { if (n === seq.current) setLoading(false); }
  };
  useEffect(() => {
    void run(() => refresh())();
    return () => { seq.current++; };
  }, []);
  return <>
    <div className="toolbar"><span className="muted">{mode === 'repository' ? 'Registered dataset metadata and source information' : 'Institutional application and agreement records'}</span><button disabled={loading} onClick={run(() => refresh(offset))}>Refresh</button></div>
    {message && <p role="alert">{message}</p>}
    {loading && <p role="status">Refreshing records…</p>}
    {mode === 'repository' ? <>
      {session.role === 'sender' && <DatasetRegistration api={api} run={run} refresh={() => refresh()} />}
      <Catalogue datasets={datasets} />
      {session.role === 'receiver' && <ApplicationForm datasets={datasets} api={api} refresh={() => refresh()} run={run} />}
      {session.role === 'receiver' && <Link to="/agreements">View submitted requests and agreements →</Link>}
    </> : <>
      <div className="actions"><button disabled={loading || offset === 0} onClick={run(() => refresh(Math.max(0, offset - 20)))}>Previous</button><span>Page {Math.floor(offset / 20) + 1} · Up to 20 records</span><button disabled={loading || applications.length < 20} onClick={run(() => refresh(offset + 20))}>Next</button></div>
      <ApplicationList applications={applications} session={session} api={api} refresh={() => refresh(offset)} run={run}
        showReviews={mode !== 'agreements' || session.role === 'sender'} datasetTitles={Object.fromEntries(datasets.map(d => [d.id, d.title]))}>
        {a => mode === 'agreements' && (a.status === 'approved' || a.status === 'withdrawn') && (
          <div key={a.id + ':' + a.status + ':' + a.binding}>
            <AgreementPanel application={a} session={session} api={api} assertSession={assertSession} refresh={() => refresh(offset)} />
            {session.role === 'receiver' && a.status === 'approved' && <DatasetViewer application={a} api={api} />}
          </div>
        )}
      </ApplicationList>
      {session.role === 'sender' && mode !== 'agreements' && <Link to="/dashboard/agreements">Manage approved agreements on-chain →</Link>}
      {session.role === 'receiver' && <Link to="/repository">Request access to a dataset →</Link>}
    </>}
  </>;
}

const adminPages = [
  ['/dashboard', 'Overview'], ['/dashboard/repository', 'Research repository'],
  ['/dashboard/applications', 'Access applications'], ['/dashboard/reviews', 'Privacy reviews'],
  ['/dashboard/agreements', 'Agreements'], ['/dashboard/contract', 'Blockchain registry'],
  ['/dashboard/access-records', 'Access records'],
] as const;

function SignIn({ role, auth }: { role: Session['role']; auth: ReturnType<typeof useAuthentication> }) {
  return <div className="public-wrap sign-in"><section className="panel login-panel">
    <div className="login-title"><h1>{role === 'sender' ? 'Admin sign-in' : 'Connect your wallet'}</h1><p>{role === 'sender' ? 'Institutional administration' : 'Researcher access'}</p></div>
    <div className="login-body">
      {auth.session ? <>
        <p>You are authenticated as {auth.session.role === 'sender' ? 'administrator' : 'receiver'}. Sign out before using the other workspace.</p>
        <button onClick={auth.clear}>Sign out</button>
      </> : <>
        <p>Select the designated {role === 'sender' ? 'institutional sender' : 'receiver'} account in MetaMask. Sign the authentication challenge to begin a session.</p>
        <button className="primary" disabled={auth.busy} onClick={() => void auth.login(role)}>{auth.busy ? 'Authenticating…' : 'Authenticate with wallet'}</button>
        {auth.busy && <button onClick={auth.clear}>Cancel</button>}
      </>}
      {auth.message && <p role="status">{auth.message}</p>}
      <Link to="/help">Need help?</Link>
    </div>
  </section></div>;
}

function Site() {
  const auth = useAuthentication();
  const { path } = useNavigation();
  const admin = path === '/dashboard' || path.startsWith('/dashboard/');
  const adminPage = adminPages.find(([url]) => url === path);
  const receiver = path === '/agreements' || path === '/repository';
  const role = admin ? 'sender' : 'receiver';
  const authenticated = auth.session?.role === role;
  useEffect(() => { document.title = (adminPage?.[1] ?? ({ '/': 'Research data sharing', '/agreements': 'My agreements', '/repository': 'Research repository', '/about': 'About', '/research': 'Research & insights', '/help': 'Help', '/support': 'Support' } as Record<string,string>)[path] ?? 'Page not found') + ' | DataPact'; }, [path, adminPage]);
  let body;
  if ((admin || receiver) && !authenticated) body = <SignIn role={role} auth={auth} />;
  else if (auth.session && (admin || receiver)) {
    const session = auth.session;
    const api = auth.apiFor(session);
    const props = { session, api, assertSession: auth.assertSession };
    const mode = path.endsWith('/repository') ? 'repository' : path.endsWith('/applications') ? 'applications' : path.endsWith('/reviews') ? 'reviews' : 'agreements';
    body = admin ? <div className="admin-layout">
      <aside className="admin-sidebar"><h2>Administration</h2><nav aria-label="Administration">{adminPages.map(([url,label]) => <Link key={url} to={url}>{label}</Link>)}</nav><div className="side-account"><span>Institutional wallet</span><code>{session.wallet.slice(0, 10)}…{session.wallet.slice(-6)}</code><button onClick={auth.clear}>Sign out</button></div></aside>
      <section className="admin-main" key={session.token + path}><div className="page-title"><h1>{adminPage?.[1] ?? 'Page not found'}</h1></div>
        {path === '/dashboard' ? <Overview api={api}/> : path === '/dashboard/contract' ? <ContractOverview {...props}/> : path === '/dashboard/access-records' ? <Releases api={api}/> : adminPage ? <Workspace {...props} mode={mode}/> : <Link to="/dashboard">Return to overview</Link>}
      </section>
    </div> : <div className="public-wrap workspace" key={session.token + path}><div className="page-title"><h1>{path === '/repository' ? 'Research repository' : 'My agreements'}</h1><p className="muted">Authenticated researcher · {session.wallet.slice(0, 10)}…{session.wallet.slice(-6)}</p></div><Workspace {...props} mode={mode}/></div>;
  } else body = path === '/' ? <Home/> : path === '/about' ? <About/> : path === '/research' ? <Research/> : path === '/help' ? <Help/> : path === '/support' ? <Support/> : <div className="public-wrap"><h1>Page not found</h1><Link to="/">Go to homepage</Link></div>;
  return <div className="datapact-dashboard site-shell">
    <a className="skip" href="#main-content">Skip to content</a>
    <header className="site-header"><div className="header-inner"><Link to="/" className="brand"><span className="brand-mark">D</span>datapact<span className="brand-dot">.</span></Link>
      <nav aria-label="Main navigation"><Link to="/agreements">My agreements</Link><Link to="/about">About</Link><Link to="/research">Research &amp; insights</Link><Link to="/help">Help</Link><Link to="/support">Support</Link></nav>
      <div className="header-actions"><Link to="/dashboard" className="btn primary">Admin dashboard ↗</Link>{auth.session && <button onClick={auth.clear}>Sign out</button>}</div>
    </div></header>
    <main id="main-content">{body}</main>
    <footer><Link to="/" className="brand">datapact.</Link><span>Research prototype · Controlled read-only access</span><Link to="/help">Help &amp; guidance</Link></footer>
  </div>;
}
export function App() { return <NavigationProvider><Site/></NavigationProvider>; }
