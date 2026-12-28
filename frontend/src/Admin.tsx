import { useEffect, useRef, useState } from 'react';
import { BrowserProvider, Contract, getAddress, ZeroAddress, sha256, toUtf8Bytes } from 'ethers';
import { walletProvider } from './useAuthentication.js';
import type { Api, Session, Dataset } from './types.js';
import { Link } from './navigation.js';
import { RecordsPanel, RecordsEmpty } from './RecordsPanel.js';

type Summary = {
  datasets: number;
  applications: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    withdrawn: number;
  };
  releases: { total: number; rows: number };
};
type Release = {
  id: string;
  agreement: string;
  dataset: string;
  version: string;
  receiver: string;
  offset: number;
  row_count: number;
  released_at: number;
};
type Deployment = {
  sender: string;
  receiver: string;
  chainId: number;
  contract: string;
  codeHash: string;
};

export function Overview({ api }: { api: Api }) {
  const [data, setData] = useState<Summary | null>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [deployment, setDeployment] = useState<Deployment | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setError('');
    setData(null);
    try {
      const [summary, catalogue, config] = await Promise.all([
        api<Summary>('admin/summary').catch((e) => {
          throw Error(
            String(e).includes('404')
              ? 'Sender summary endpoint unavailable (HTTP 404). Restart the backend from the current DataPact revision and sign in again.'
              : 'Sender summary: ' + String(e)
          );
        }),
        api<Dataset[]>('datasets'),
        api<Deployment>('config'),
      ]);
      setData(summary);
      setDatasets(catalogue);
      setDeployment(config);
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
        <p>Institutional repository overview</p>
        <button disabled={busy} onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Loading repository totals…</p>}
      {data && (
        <>
          <div className="metrics">
            {[
              ['Registered datasets', data.datasets, '/dashboard/repository'],
              ['Pending applications', data.applications.pending, '/dashboard/applications'],
              ['Approved applications', data.applications.approved, '/dashboard/agreements'],
              ['Page releases', data.releases.total, '/dashboard/access-records'],
            ].map(([label, count, to]) => (
              <Link key={String(label)} to={String(to)} className="metric">
                <span>{label}</span>
                <strong>{count}</strong>
                <small>View records →</small>
              </Link>
            ))}
          </div>
          <p className="muted">
            Repository totals, not live blockchain access decisions. {data.releases.rows} row
            disclosures, including repeated views.
          </p>
          <section className="panel">
            <div className="toolbar">
              <h2>Research repository</h2>
              <Link to="/dashboard/repository">View repository →</Link>
            </div>
            {datasets.length === 0 ? (
              <p>No registered datasets yet.</p>
            ) : (
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Repository records"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Dataset</th>
                      <th>Version</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasets.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <strong>{d.title}</strong>
                          <br />
                          <span className="muted">
                            {d.description ?? 'No description available'}
                          </span>
                        </td>
                        <td>{d.version}</td>
                        <td>
                          <span className="dp-status dp-status-approved">Registered</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <div className="two-grid">
            <section className="panel">
              <h2>Application status</h2>
              <dl className="status-counts">
                {Object.entries(data.applications).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <Link to="/dashboard/applications">Review applications →</Link>
            </section>
            <section className="panel">
              <h2>Smart contract</h2>
              {deployment && (
                <dl className="dp-term-grid">
                  <div>
                    <dt>Network</dt>
                    <dd>
                      {deployment.chainId === 11155111
                        ? 'Ethereum Sepolia'
                        : deployment.chainId === 31337
                          ? 'Local Hardhat'
                          : 'Configured network'}{' '}
                      ({deployment.chainId})
                    </dd>
                  </div>
                  <div>
                    <dt>Registry</dt>
                    <dd>
                      <code>{deployment.contract}</code>
                    </dd>
                  </div>
                </dl>
              )}
              <p className="muted">
                Configuration only. Verify deployment and inspect lifecycle events on the registry
                page.
              </p>
              <div className="actions">
                <Link to="/dashboard/contract" className="btn primary">
                  Inspect contract
                </Link>
                <Link to="/dashboard/agreements" className="btn">
                  Manage agreements
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}

export function Releases({ api }: { api: Api }) {
  const [rows, setRows] = useState<Release[]>([]);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load(page: number) {
    setBusy(true);
    setError('');
    setRows([]);
    try {
      setRows(await api<Release[]>('admin/releases?offset=' + page));
      setOffset(page);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load(0);
  }, []);
  return (
    <RecordsPanel
      description="Recorded page disclosures, most recent first. These institution-controlled records are not on-chain events."
      busy={busy}
      error={error}
      offset={offset}
      count={rows.length}
      onRefresh={() => void load(offset)}
      onPage={(page) => void load(page)}
    >
      {!busy && !error && !rows.length && (
        <RecordsEmpty
          title="No release records on this page"
          description="Authorised dataset page disclosures appear here."
        />
      )}
      {rows.length > 0 && (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Access records">
          <table className="access-records-table">
            <thead>
              <tr>
                {['Released (UTC)', 'Dataset', 'Agreement', 'Receiver', 'Offset', 'Rows'].map(
                  (t) => (
                    <th key={t} scope="col">
                      {t}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.released_at * 1000).toISOString()}</td>
                  <td>
                    {r.dataset} · {r.version}
                  </td>
                  <td>
                    <code>{r.agreement}</code>
                  </td>
                  <td>
                    <code>{r.receiver}</code>
                  </td>
                  <td>{r.offset}</td>
                  <td>{r.row_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </RecordsPanel>
  );
}

export function ContractOverview({
  api,
  session,
  assertSession,
}: {
  api: Api;
  session: Session;
  assertSession: (s: Session) => void;
}) {
  const [config, setConfig] = useState<Deployment | null>(null);
  const [verified, setVerified] = useState<{ block: number; hash: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  async function load(verify: boolean) {
    const current = ++sequence.current;
    setBusy(true);
    setVerified(null);
    setError('');
    setConfig(null);
    try {
      const c = await api<Deployment>('config');
      if (current !== sequence.current) return;
      setConfig(c);
      if (verify) {
        assertSession(session);
        if (
          ![11155111, 31337].includes(c.chainId) ||
          !/^0x[0-9a-f]{64}$/.test(c.codeHash) ||
          getAddress(c.contract) === ZeroAddress ||
          c.sender === c.receiver ||
          getAddress(c.sender) !== session.wallet
        )
          throw Error('Registry is not correctly configured.');
        const provider = new BrowserProvider(walletProvider());
        async function checkWallet() {
          assertSession(session);
          const chain = await provider.send('eth_chainId', []);
          const accounts = (await provider.send('eth_accounts', [])) as string[];
          if (
            BigInt(chain) !== BigInt(c.chainId) ||
            !accounts.length ||
            getAddress(accounts[0]) !== session.wallet
          )
            throw Error('Select the configured network and sender wallet.');
          assertSession(session);
        }
        await checkWallet();
        const block = await provider.getBlock('latest');
        if (!block?.hash) throw Error('Unable to read a confirmed block reference.');
        const registry = new Contract(
          c.contract,
          [
            'function sender() view returns (address)',
            'function receiver() view returns (address)',
          ],
          provider
        );
        const [code, sender, receiver] = await Promise.all([
          provider.getCode(c.contract, block.number),
          registry.sender({ blockTag: block.number }),
          registry.receiver({ blockTag: block.number }),
        ]);
        const repeated = await provider.getBlock(block.number);
        if (
          code === '0x' ||
          sha256(toUtf8Bytes(code.toLowerCase())) !== c.codeHash ||
          getAddress(sender) !== getAddress(c.sender) ||
          getAddress(receiver) !== getAddress(c.receiver) ||
          repeated?.hash !== block.hash
        )
          throw Error('Deployment fingerprint, roles or block reference did not match.');
        await checkWallet();
        if (current === sequence.current) setVerified({ block: block.number, hash: block.hash });
      }
    } catch (e) {
      if (current === sequence.current)
        setError(e instanceof Error ? e.message : 'Registry check failed.');
    } finally {
      if (current === sequence.current) setBusy(false);
    }
  }
  useEffect(() => {
    void load(false);
    return () => {
      sequence.current++;
    };
  }, []);
  const explorer =
    config?.chainId === 11155111 &&
    /^0x[0-9a-fA-F]{40}$/.test(config.contract) &&
    config.contract !== ZeroAddress
      ? 'https://sepolia.etherscan.io/address/' + config.contract
      : '';
  return (
    <>
      <section className="panel">
        <div className="toolbar">
          <h2>Configured deployment</h2>
          <button disabled={busy} onClick={() => void load(true)}>
            Verify deployment
          </button>
        </div>
        {busy && <p role="status">Reading deployment…</p>}
        {error && <p role="alert">{error}</p>}
        {config && (
          <dl className="dp-term-grid">
            <div>
              <dt>Network</dt>
              <dd>
                {config.chainId === 11155111
                  ? 'Ethereum Sepolia'
                  : config.chainId === 31337
                    ? 'Local Hardhat'
                    : 'Configured network'}{' '}
                ({config.chainId})
              </dd>
            </div>
            <div>
              <dt>Contract</dt>
              <dd>AgreementRegistry</dd>
            </div>
            <div>
              <dt>Registry address</dt>
              <dd>
                <code>{config.contract}</code>
              </dd>
            </div>
            <div>
              <dt>Bytecode fingerprint (configured)</dt>
              <dd>
                <code>{config.codeHash || 'Not configured'}</code>
              </dd>
            </div>
            <div>
              <dt>Sender wallet</dt>
              <dd>
                <code>{config.sender}</code>
              </dd>
            </div>
            <div>
              <dt>Receiver wallet</dt>
              <dd>
                <code>{config.receiver}</code>
              </dd>
            </div>
          </dl>
        )}
        {verified ? (
          <p className="verified" role="status">
            Bytecode and wallet roles matched at block {verified.block}.{' '}
            <code>{verified.hash}</code>
          </p>
        ) : (
          <p className="muted">
            Deployment has not been verified by this page. Configuration alone is not proof of
            on-chain state.
          </p>
        )}
        {explorer && (
          <div className="actions">
            <a className="btn" href={explorer + '#code'} target="_blank" rel="noreferrer">
              Inspect source on Etherscan ↗
            </a>
            <a className="btn" href={explorer + '#events'} target="_blank" rel="noreferrer">
              Inspect lifecycle events ↗
            </a>
          </div>
        )}
      </section>
      <section className="panel">
        <h2>Agreement lifecycle</h2>
        <p>
          AgreementCreated, AgreementAccepted and AgreementRevoked are registry events. Inspect the
          event history on the explorer or open an individual agreement to check its actual state
          and submit an authorised transaction.
        </p>
        <Link to="/dashboard/agreements" className="btn primary">
          Open agreements →
        </Link>
      </section>
    </>
  );
}
