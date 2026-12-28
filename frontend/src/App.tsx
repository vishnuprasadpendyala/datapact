import { useEffect, useRef, useState } from 'react';
import { Catalogue, DatasetRegistration } from './Catalogue.js';
import { useAuthentication, walletProvider } from './useAuthentication.js';
import type { Dataset, Session, Api, Run, Application } from './types.js';
import { ApplicationForm, ApplicationList } from './Governance.js';
import { AgreementPanel } from './Agreements.js';
import { DatasetViewer } from './DatasetViewer.js';
import { Link, NavigationProvider, useNavigation } from './navigation.js';
import { Home, About, Research, Help, Support } from './PublicPages.js';
import { Overview, Releases, ContractOverview } from './Admin.js';
import { AgreementEvidence } from './AgreementEvidence.js';
import {
  senderPages,
  receiverPages,
  workspaceRoute,
  canEnterWorkspace,
  dashboardFor,
  roleName,
} from './workspace-routes.js';
import { ThemeToggle } from './ThemeToggle.js';
import { RecordsPanel } from './RecordsPanel.js';
import './site.css';

function Workspace({
  session,
  api,
  assertSession,
  mode,
}: {
  session: Session;
  api: Api;
  assertSession: (s: Session) => void;
  mode: 'repository' | 'applications' | 'reviews' | 'agreements' | 'history';
}) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [message, setMessage] = useState('');
  const [applications, setApplications] = useState<Application[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const run: Run = (work) => async () => {
    try {
      setMessage('');
      await work();
    } catch (error) {
      setMessage(String(error));
    }
  };
  const refresh = async (page = 0) => {
    const n = ++seq.current;
    setLoading(true);
    try {
      const [d, a] = await Promise.all([
        api<Dataset[]>('datasets'),
        mode === 'repository'
          ? Promise.resolve([] as Application[])
          : api<Application[]>(
              'applications?offset=' +
                page +
                (mode === 'agreements'
                  ? '&view=agreements'
                  : mode === 'reviews'
                    ? '&view=pending'
                    : '')
            ),
      ]);
      if (n === seq.current) {
        setDatasets(d);
        setApplications(a);
        setOffset(page);
      }
    } finally {
      if (n === seq.current) setLoading(false);
    }
  };
  useEffect(() => {
    void run(() => refresh())();
    return () => {
      seq.current++;
    };
  }, []);
  return (
    <>
      {mode === 'repository' ? (
        <>
          <div className="toolbar">
            <span className="muted">Registered dataset metadata and source information</span>
            <button disabled={loading} onClick={run(() => refresh(offset))}>
              Refresh
            </button>
          </div>
          {message && <p role="alert">{message}</p>}
          {loading && <p role="status">Refreshing records…</p>}
          {session.role === 'sender' && (
            <DatasetRegistration api={api} run={run} refresh={() => refresh()} />
          )}
          <Catalogue datasets={datasets} />
          {session.role === 'receiver' && (
            <ApplicationForm datasets={datasets} api={api} refresh={() => refresh()} run={run} />
          )}
          {session.role === 'receiver' && (
            <Link to="/receiver/applications">View submitted requests →</Link>
          )}
        </>
      ) : (
        <>
          <RecordsPanel
            description={
              mode === 'reviews'
                ? 'Pending requests awaiting privacy assessment'
                : mode === 'agreements'
                  ? 'Approved and withdrawn agreements'
                  : mode === 'history'
                    ? 'Application evidence and access history'
                    : 'Submitted access applications'
            }
            busy={loading}
            error={message}
            offset={offset}
            count={applications.length}
            onRefresh={run(() => refresh(offset))}
            onPage={(page) => void run(() => refresh(page))()}
          >
            <ApplicationList
              showEmpty={!loading && !message}
              applications={applications}
              session={session}
              api={api}
              refresh={() => refresh(offset)}
              run={run}
              listMode={
                mode === 'agreements' ? 'agreements' : mode === 'reviews' ? 'pending' : 'all'
              }
              datasetTitles={Object.fromEntries(datasets.map((d) => [d.id, d.title]))}
            >
              {(a, expanded) =>
                mode === 'history' ? (
                  <AgreementEvidence api={api} id={a.id} />
                ) : (
                  mode === 'agreements' &&
                  (a.status === 'approved' || a.status === 'withdrawn') && (
                    <div key={a.id + ':' + a.status + ':' + a.binding}>
                      <AgreementPanel
                        active={expanded}
                        application={a}
                        session={session}
                        api={api}
                        assertSession={assertSession}
                        refresh={() => refresh(offset)}
                      />
                      {session.role === 'receiver' && a.status === 'approved' && (
                        <DatasetViewer application={a} api={api} />
                      )}
                    </div>
                  )
                )
              }
            </ApplicationList>
          </RecordsPanel>
          {session.role === 'sender' && mode !== 'agreements' && (
            <Link to="/dashboard/agreements">Manage approved agreements on-chain →</Link>
          )}
          {session.role === 'receiver' && (
            <div className="actions">
              <Link to="/receiver/repository">Request access to a dataset →</Link>
              {mode === 'applications' && (
                <Link to="/receiver/agreements">Open my agreements →</Link>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

function RoleSelection({ auth }: { auth: ReturnType<typeof useAuthentication> }) {
  return (
    <section className="public-wrap role-selection">
      <h1>Welcome to DataPact</h1>
      <p className="lead">Choose your role to continue.</p>
      {auth.session && (
        <p role="status">
          Signed in as {roleName(auth.session.role)}. To change roles, sign out and select the other
          wallet in MetaMask.
        </p>
      )}
      <div className="two-grid role-grid">
        <article className="panel role-card">
          <h2>Sender</h2>
          <p>
            Register datasets, review access requests, manage agreements and inspect access records.
          </p>
          <Link className="btn primary" to="/dashboard">
            {auth.session?.role === 'sender' ? 'Open Sender dashboard' : 'Sign in as Sender'}
          </Link>
        </article>
        <article className="panel role-card">
          <h2>Receiver</h2>
          <p>
            Explore datasets, request access, accept agreements and view approved research data.
          </p>
          <Link className="btn primary" to="/receiver">
            {auth.session?.role === 'receiver' ? 'Open Receiver dashboard' : 'Sign in as Receiver'}
          </Link>
        </article>
      </div>
      <p className="muted">
        Your wallet determines your role. Choosing a role does not grant additional permissions.
      </p>
      <Link to="/help">Need help signing in?</Link>
    </section>
  );
}

function SignIn({
  role,
  auth,
}: {
  role: Session['role'];
  auth: ReturnType<typeof useAuthentication>;
}) {
  const name = roleName(role);
  return (
    <div className="public-wrap sign-in">
      <section className="panel login-panel">
        <div className="login-title">
          <h1>{name} sign-in</h1>
        </div>
        <div className="login-body">
          {auth.session ? (
            <>
              <p>
                You are signed in as {roleName(auth.session.role)}. Sign out and select your {name}{' '}
                wallet in MetaMask to continue here.
              </p>
              <button className="primary" onClick={auth.clear}>
                Sign out to switch wallet
              </button>
              <Link to={dashboardFor(auth.session.role)}>
                Return to {roleName(auth.session.role)} dashboard
              </Link>
            </>
          ) : (
            <>
              <p>Select your {name} wallet in MetaMask, then sign the authentication challenge.</p>
              <button
                className="primary"
                disabled={auth.busy}
                onClick={() => void auth.login(role)}
              >
                {auth.busy ? 'Authenticating…' : 'Sign in as ' + name}
              </button>
              {auth.busy && <button onClick={auth.clear}>Cancel</button>}
            </>
          )}
          {auth.message && <p role="status">{auth.message}</p>}
          <Link to="/sign-in">Choose another role</Link>
          <Link to="/help">Need help?</Link>
        </div>
      </section>
    </div>
  );
}

function Account({
  session,
  api,
  assertSession,
  clear,
}: {
  session: Session;
  api: Api;
  assertSession: (s: Session) => void;
  clear: () => void;
}) {
  const [network, setNetwork] = useState('Checking…');
  const { go } = useNavigation();
  useEffect(() => {
    let current = true;
    async function readNetwork() {
      try {
        assertSession(session);
        const [config, walletChain] = await Promise.all([
          api<{ chainId: number }>('config'),
          walletProvider().request({ method: 'eth_chainId' }),
        ]);
        assertSession(session);
        const chain = Number(walletChain);
        if (!Number.isSafeInteger(chain) || chain <= 0) throw Error('Invalid network');
        const label =
          chain === 11155111
            ? 'Ethereum Sepolia'
            : chain === 31337
              ? 'Local Hardhat'
              : 'Chain ' + chain;
        if (current)
          setNetwork(
            label +
              (chain !== config.chainId ? ' · Wrong network (expected ' + config.chainId + ')' : '')
          );
      } catch {
        if (current) setNetwork('Network unavailable');
      }
    }
    void readNetwork();
    return () => {
      current = false;
    };
  }, [session]);
  return (
    <div className="side-account">
      <strong>{roleName(session.role)}</strong>
      <span>Connected wallet</span>
      <code title={session.wallet}>{session.wallet}</code>
      <span>Wallet network</span>
      <strong>{network}</strong>
      <button
        onClick={() => {
          clear();
          go('/sign-in');
        }}
      >
        Switch wallet / role
      </button>
      <button onClick={clear}>Sign out</button>
    </div>
  );
}

function ReceiverOverview({ api }: { api: Api }) {
  const [data, setData] = useState<{ datasets: Dataset[]; applications: Application[] } | null>(
    null
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setError('');
    setData(null);
    try {
      const [datasets, applications] = await Promise.all([
        api<Dataset[]>('datasets'),
        api<Application[]>('applications?offset=0'),
      ]);
      setData({ datasets, applications });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <>
      <div className="toolbar">
        <p>Manage your research access.</p>
        <button disabled={busy} onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {busy && <p role="status">Loading your records…</p>}
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <div className="metrics receiver-metrics">
            <Link className="metric" to="/receiver/repository">
              <span>Registered datasets</span>
              <strong>{data.datasets.length}</strong>
              <small>Explore datasets →</small>
            </Link>
            <Link className="metric" to="/receiver/applications">
              <span>Pending requests (latest page)</span>
              <strong>{data.applications.filter((a) => a.status === 'pending').length}</strong>
              <small>View applications →</small>
            </Link>
            <Link className="metric" to="/receiver/agreements">
              <span>Approved requests (latest page)</span>
              <strong>{data.applications.filter((a) => a.status === 'approved').length}</strong>
              <small>View agreements →</small>
            </Link>
          </div>
          <p className="muted">
            Application counts cover the latest page (up to 20). Approval alone does not grant
            access.
          </p>
          <section className="panel">
            <h2>Recent applications</h2>
            {!data.applications.length ? (
              <p>You have not submitted any applications.</p>
            ) : (
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Recent applications"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Dataset</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.applications.map((a) => (
                      <tr key={a.id}>
                        <td>{data.datasets.find((d) => d.id === a.dataset)?.title ?? a.dataset}</td>
                        <td>
                          <span className={'dp-status dp-status-' + a.status}>{a.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Link to="/receiver/applications">View all applications →</Link>
          </section>
        </>
      )}
      <div className="two-grid">
        <Link className="feature-card" to="/receiver/agreements">
          <strong>My agreements →</strong>
          <p>Review terms, accept agreements, verify access and view approved dataset pages.</p>
        </Link>
        <Link className="feature-card" to="/receiver/access-history">
          <strong>Access history →</strong>
          <p>Inspect recorded decisions and page disclosures for your own applications.</p>
        </Link>
      </div>
    </>
  );
}

function Site() {
  const auth = useAuthentication();
  const { path } = useNavigation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(path);
  useEffect(() => {
    if (previousPath.current !== path) {
      previousPath.current = path;
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [path]);
  const route = workspaceRoute(path);
  const publicTitles: Record<string, string> = {
    '/': 'Research data sharing',
    '/sign-in': 'Choose your role',
    '/about': 'About',
    '/research': 'Research & insights',
    '/help': 'Help',
    '/support': 'Support',
  };
  useEffect(() => {
    document.title =
      (route
        ? roleName(route.role) + ' · ' + route.title
        : (publicTitles[path] ?? 'Page not found')) + ' | DataPact';
  }, [path]);
  let body;
  if (route && !canEnterWorkspace(route.role, auth.session))
    body = <SignIn role={route.role} auth={auth} />;
  else if (auth.session && route) {
    const session = auth.session;
    const api = auth.apiFor(session);
    const props = { session, api, assertSession: auth.assertSession };
    const sender = route.role === 'sender';
    const pages = sender ? senderPages : receiverPages;
    const canonical = route.path;
    const mode = canonical.endsWith('/repository')
      ? 'repository'
      : canonical.endsWith('/applications')
        ? 'applications'
        : canonical.endsWith('/reviews')
          ? 'reviews'
          : canonical.endsWith('/access-history')
            ? 'history'
            : 'agreements';
    body = (
      <div className="admin-layout" key={session.token + ':' + route.role}>
        <aside className="admin-sidebar">
          <h2>{roleName(route.role)} dashboard</h2>
          <nav aria-label={roleName(route.role) + ' navigation'}>
            {pages.map(([url, label]) => (
              <Link key={url} to={url} current={canonical === url}>
                {label}
              </Link>
            ))}
          </nav>
          <Account {...props} clear={auth.clear} />
        </aside>
        <section className="admin-main" key={canonical}>
          <div className="page-title">
            <p className="eyebrow">{roleName(route.role)} dashboard</p>
            <h1>{route.title}</h1>
          </div>
          {canonical === '/dashboard' ? (
            <Overview api={api} />
          ) : canonical === '/receiver' ? (
            <ReceiverOverview api={api} />
          ) : canonical === '/dashboard/contract' ? (
            <ContractOverview {...props} />
          ) : canonical === '/dashboard/access-records' ? (
            <Releases api={api} />
          ) : (
            <Workspace {...props} mode={mode} />
          )}
        </section>
      </div>
    );
  } else
    body =
      path === '/' ? (
        <Home />
      ) : path === '/sign-in' ? (
        <RoleSelection auth={auth} />
      ) : path === '/about' ? (
        <About />
      ) : path === '/research' ? (
        <Research />
      ) : path === '/help' ? (
        <Help />
      ) : path === '/support' ? (
        <Support />
      ) : (
        <div className="public-wrap">
          <h1>Page not found</h1>
          <Link to="/">Go to homepage</Link>
        </div>
      );
  return (
    <div className="datapact-dashboard site-shell">
      <a className="skip" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">D</span>datapact<span className="brand-dot">.</span>
          </Link>
          <nav aria-label="Main navigation">
            <Link to="/about">About</Link>
            <Link to="/research">Research &amp; insights</Link>
            <Link to="/help">Help</Link>
            <Link to="/support">Support</Link>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            {auth.session ? (
              <>
                <Link to={dashboardFor(auth.session.role)} className="btn primary">
                  {roleName(auth.session.role)} dashboard
                </Link>
                <Link to="/sign-in">Switch role</Link>
              </>
            ) : (
              <Link to="/sign-in" className="btn primary">
                Sign in
              </Link>
            )}
            {auth.session && <button onClick={auth.clear}>Sign out</button>}
          </div>
        </div>
      </header>
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        {body}
      </main>
      <footer>
        <Link to="/" className="brand">
          datapact.
        </Link>
        <span>Research data access management · Research prototype</span>
        <Link to="/help">Help &amp; guidance</Link>
      </footer>
    </div>
  );
}
export function App() {
  return (
    <NavigationProvider>
      <Site />
    </NavigationProvider>
  );
}
