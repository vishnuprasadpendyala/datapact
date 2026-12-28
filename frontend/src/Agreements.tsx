import { useEffect, useRef, useState } from 'react';
import {
  BrowserProvider,
  Contract,
  Interface,
  ZeroAddress,
  getAddress,
  isError,
  sha256,
  toUtf8Bytes,
} from 'ethers';
import { walletProvider } from './useAuthentication.js';
import { AgreementEvidence } from './AgreementEvidence.js';
import { approvedBinding, type Deployment } from './commitment.js';
import type { Api, Application, Dataset, Session } from './types.js';
import { approvalStart, approvalTime, eventWindow } from './event-window.js';

type Snapshot = {
  exists: boolean;
  accepted: boolean;
  revoked: boolean;
  expired: boolean;
  matches: boolean;
};
type Action = 'create' | 'accept' | 'revoke';
const fingerprint = /^0x[0-9a-f]{64}$/;
const hash = (value: string) => sha256(toUtf8Bytes(value));
const registry = new Interface([
  'function sender() view returns (address)',
  'function receiver() view returns (address)',
  'function getAgreement(bytes32 agreementId) view returns (tuple(address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry, bool accepted, bool revoked))',
  'function createAgreement(bytes32 agreementId, address receiver_, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)',
  'function acceptAgreement(bytes32 agreementId, bytes32 termsHash)',
  'function revokeAgreement(bytes32 agreementId)',
  'event AgreementCreated(bytes32 indexed agreementId, address indexed receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)',
  'event AgreementAccepted(bytes32 indexed agreementId, address indexed receiver)',
  'event AgreementRevoked(bytes32 indexed agreementId, address indexed sender)',
  'error AgreementNotFound()',
  'error InvalidWallets()',
  'error Unauthorised()',
  'error InvalidParameters()',
  'error AgreementAlreadyExists()',
  'error InvalidAgreementState()',
  'error TermsMismatch()',
]);

function message(error: unknown) {
  if (isError(error, 'ACTION_REJECTED')) return 'Transaction rejected in MetaMask.';
  if (isError(error, 'CALL_EXCEPTION'))
    return 'The contract rejected this operation. Refresh the agreement state.';
  if (isError(error, 'TIMEOUT'))
    return 'Confirmation timed out. Check MetaMask and refresh before retrying.';
  return error instanceof Error ? error.message : 'Operation failed.';
}

/**
 * Displays agreement evidence and submits explicit, role-specific wallet transactions.
 * @remarks The displayed blockchain snapshot guides UI actions but is not an
 * authorisation decision. Only the backend decides effective repository access.
 */
export function AgreementPanel({
  active,
  application,
  session,
  api,
  assertSession,
  refresh,
}: {
  active: boolean;
  application: Application;
  session: Session;
  api: Api;
  assertSession: (s: Session) => void;
  refresh: () => Promise<void>;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [txHash, setTxHash] = useState('');
  const [txChain, setTxChain] = useState<number | null>(null);
  const [permission, setPermission] = useState('');
  const [consent, setConsent] = useState(false);
  const [scanEnd, setScanEnd] = useState('');
  const [eventHistory, setEventHistory] = useState<{
    start: number;
    end: number;
    latest: number;
    chainId: number;
    events: { name: string; hash: string; block: number; index: number }[];
  } | null>(null);
  const [eventError, setEventError] = useState('');
  const [explorerRegistry, setExplorerRegistry] = useState('');

  const lock = useRef(false);
  const id = application.id;

  async function walletCheck(config: Deployment) {
    assertSession(session);
    const eth = walletProvider();
    const chain = await eth.request({ method: 'eth_chainId' });
    const accounts = await eth.request({ method: 'eth_accounts' });
    assertSession(session);
    if (typeof chain !== 'string' || BigInt(chain) !== BigInt(config.chainId)) {
      throw Error(`Select the configured network (chain ${config.chainId}) in MetaMask.`);
    }
    if (
      !Array.isArray(accounts) ||
      typeof accounts[0] !== 'string' ||
      getAddress(accounts[0]) !== session.wallet
    ) {
      throw Error('Select the authenticated wallet in MetaMask and sign in again.');
    }
  }

  async function inspect() {
    assertSession(session);
    const [config, a, datasets] = await Promise.all([
      api<Deployment>('config'),
      api<Application>(`applications/${id}`),
      api<Dataset[]>('datasets'),
    ]);
    if (
      ![31337, 11155111].includes(config.chainId) ||
      !fingerprint.test(config.codeHash) ||
      getAddress(config.contract) === ZeroAddress ||
      config.sender === config.receiver ||
      session.wallet !== config[session.role]
    )
      throw Error('Invalid deployment configuration.');
    if (
      a.id !== id ||
      a.binding !== application.binding ||
      a.terms !== application.terms ||
      a.status !== application.status
    ) {
      throw Error('The application changed. Refresh the dashboard before continuing.');
    }
    const d = datasets.find((item) => item.id === a.dataset);
    if (!d) throw Error('Registered dataset not found.');
    const b = approvedBinding(a, d, config);
    await walletCheck(config);
    const provider = new BrowserProvider(walletProvider());
    const code = await provider.getCode(config.contract);
    if (code === '0x' || hash(code.toLowerCase()) !== config.codeHash)
      throw Error('Registry bytecode fingerprint mismatch.');
    const contract = new Contract(config.contract, registry, provider);
    const [sender, receiver, block] = await Promise.all([
      contract.sender(),
      contract.receiver(),
      provider.getBlock('latest'),
    ]);
    if (
      getAddress(sender) !== config.sender ||
      getAddress(receiver) !== config.receiver ||
      !block
    ) {
      throw Error('Registry roles or blockchain state could not be verified.');
    }
    const expired = block.timestamp >= b.expiry || Math.floor(Date.now() / 1000) >= b.expiry;
    let state: Snapshot;
    try {
      const record = await contract.getAgreement(id);
      state = {
        exists: true,
        accepted: record.accepted === true,
        revoked: record.revoked === true,
        expired,
        matches:
          getAddress(record.receiver) === b.receiver &&
          record.datasetHash === b.datasetHash &&
          record.termsHash === b.termsHash &&
          record.expiry === BigInt(b.expiry),
      };
    } catch (error) {
      // A transport failure is never interpreted as an absent agreement.
      if (
        !isError(error, 'CALL_EXCEPTION') ||
        error.data !== registry.getError('AgreementNotFound')?.selector
      )
        throw error;
      state = { exists: false, accepted: false, revoked: false, expired, matches: false };
    }
    await walletCheck(config);
    return { a, b, config, provider, contract, state };
  }

  async function execute(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    setPermission('');
    try {
      await work();
    } catch (error) {
      setSnapshot(null);
      setError(message(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Only an expanded agreement triggers an automatic read. No signature
  // request, transaction or repository access occurs during this refresh.
  function refreshState() {
    return execute(async () => {
      setSnapshot(null);
      setSnapshot((await inspect()).state);
    });
  }
  useEffect(() => {
    if (active) void refreshState();
  }, [active]);

  function permittedAction(action: Action, a: Application, state: Snapshot) {
    const legacy = JSON.parse(a.terms ?? '{}').commitmentVersion !== 2;
    if (action === 'create')
      return (
        !legacy &&
        session.role === 'sender' &&
        a.status === 'approved' &&
        !state.exists &&
        !state.expired
      );
    if (action === 'accept')
      return (
        !legacy &&
        session.role === 'receiver' &&
        a.status === 'approved' &&
        state.exists &&
        state.matches &&
        !state.accepted &&
        !state.revoked &&
        !state.expired &&
        consent
      );
    // Withdrawal and revocation are independent. Revocation is allowed even after expiry.
    return session.role === 'sender' && state.exists && !state.revoked;
  }

  function transact(action: Action) {
    return execute(async () => {
      setSnapshot(null);
      setTxHash('');
      const { a, b, config, provider, contract, state } = await inspect();
      if (!permittedAction(action, a, state))
        throw Error('This action is not permitted in the current agreement state.');
      const signer = await provider.getSigner(session.wallet);
      const connected = contract.connect(signer) as Contract;
      // Re-read the approval after network queries and before asking MetaMask to sign.
      const fresh = await api<Application>(`applications/${id}`);
      if (fresh.status !== a.status || fresh.binding !== a.binding || fresh.terms !== a.terms)
        throw Error('Approval changed; refresh the application.');
      await walletCheck(config);
      const tx =
        action === 'create'
          ? await connected.createAgreement(b.id, b.receiver, b.datasetHash, b.termsHash, b.expiry)
          : action === 'accept'
            ? await connected.acceptAgreement(b.id, b.termsHash)
            : await connected.revokeAgreement(b.id);
      setTxHash(tx.hash);
      setTxChain(config.chainId);
      setNotice('Transaction submitted. Waiting for confirmation.');
      const receipt = await provider.waitForTransaction(tx.hash, 1, 120000);
      if (!receipt || receipt.status !== 1)
        throw Error('Transaction was not confirmed successfully. Check MetaMask before retrying.');
      setNotice('Transaction confirmed.');
      setConsent(false);
      await refresh();
      setSnapshot((await inspect()).state);
    });
  }

  // Read durable on-chain events, scoped to this agreement and a bounded block window.
  // Never rely on a locally cached or user-entered transaction hash as verified evidence.
  function scanEvents(mode: 'approval' | 'latest' | 'end' | 'start', input = '') {
    return execute(async () => {
      setEventHistory(null);
      setEventError('');
      try {
        const { a, b, config, provider } = await inspect();
        setExplorerRegistry(
          config.chainId === 11155111
            ? 'https://sepolia.etherscan.io/address/' + config.contract + '#events'
            : ''
        );
        const latest = await provider.getBlock('latest');
        if (!latest) throw Error('Latest block unavailable.');
        let bounds: { start: number; end: number };
        if (mode === 'approval') {
          const start = await approvalStart(
            latest,
            approvalTime(b.expiry, a.duration),
            async (number) => {
              assertSession(session);
              const block = await provider.getBlock(number);
              assertSession(session);
              return block;
            }
          );
          bounds = eventWindow(start, latest.number, 'forward');
        } else if (mode === 'latest') {
          bounds = eventWindow(latest.number, latest.number, 'backward');
        } else {
          if (!/^\d+$/.test(input.trim())) throw Error('Enter a valid block number.');
          bounds = eventWindow(
            Number(input),
            latest.number,
            mode === 'start' ? 'forward' : 'backward'
          );
        }
        const { start, end } = bounds;
        const before = await provider.getBlock(end);
        if (!before?.hash) throw Error('Block reference unavailable.');
        const topics = ['AgreementCreated', 'AgreementAccepted', 'AgreementRevoked'].map(
          (name) => registry.getEvent(name)!.topicHash
        );
        const logs = await provider.getLogs({
          address: config.contract,
          fromBlock: start,
          toBlock: end,
          topics: [topics, id],
        });
        const after = await provider.getBlock(end);
        await walletCheck(config);
        if (!after || after.hash !== before.hash) throw Error('Block changed during event lookup.');
        const events = logs
          .map((log) => {
            const event = registry.parseLog({ topics: log.topics, data: log.data });
            if (
              log.removed ||
              !event ||
              event.args[0] !== id ||
              getAddress(log.address) !== config.contract ||
              log.blockNumber < start ||
              log.blockNumber > end ||
              !fingerprint.test(log.transactionHash)
            )
              throw Error('Invalid event response.');
            return {
              name: event.name,
              hash: log.transactionHash,
              block: log.blockNumber,
              index: log.index,
            };
          })
          .sort((a, b) => a.block - b.block || a.index - b.index);
        setEventHistory({ start, end, latest: latest.number, chainId: config.chainId, events });
        setScanEnd(String(end));
      } catch {
        assertSession(session);
        setEventError(
          'Event lookup unavailable. Check the wallet, network and RPC limits. If historical block lookup is unavailable, use Latest events, a known block number or the registry explorer.'
        );
      }
    });
  }

  function checkPermission() {
    return execute(async () => {
      assertSession(session);
      try {
        const result = await api<{ permitted: boolean }>(`permission/${id}`);
        assertSession(session);
        setPermission(
          result.permitted === true
            ? 'Backend permitted access at the time of this check.'
            : 'Backend did not permit access.'
        );
      } catch (error) {
        assertSession(session);
        if (error instanceof Error && error.message === 'Request denied: 403') {
          setPermission('Backend denied access. One or more required conditions failed.');
        } else if (error instanceof Error && error.message === 'Request denied: 503') {
          setPermission(
            'Blockchain verification temporarily unavailable (HTTP 503). Access remains blocked; try again later.'
          );
        } else {
          setPermission('Permission could not be verified. Access must remain denied.');
        }
      }
    });
  }

  let legacyTerms = true;
  try {
    legacyTerms = JSON.parse(application.terms ?? '{}').commitmentVersion !== 2;
  } catch {
    /* Invalid terms cannot enable actions. */
  }
  const stateLabel = !snapshot
    ? 'Not checked'
    : !snapshot.exists
      ? 'Not created'
      : snapshot.revoked
        ? 'Revoked'
        : snapshot.expired
          ? 'Expired'
          : snapshot.accepted
            ? 'Accepted'
            : 'Created, awaiting acceptance';
  return (
    <section
      aria-busy={busy}
      style={{ borderTop: '1px solid var(--line)', marginTop: 16, paddingTop: 12 }}
    >
      <h3>Blockchain agreement</h3>
      <p>
        Institutional approval: <strong>{application.status}</strong> | On-chain state:{' '}
        <strong>{busy && !snapshot ? 'Checking…' : stateLabel}</strong>
      </p>
      <p>
        Agreement ID: <code>{id}</code>
      </p>
      {legacyTerms && (
        <p className="dp-muted">
          Legacy unsalted commitment. Historical inspection and revocation remain available. Create
          a new request to use salted terms; new creation and acceptance of legacy terms are
          disabled in this interface.
        </p>
      )}
      {session.role === 'sender' && application.status === 'withdrawn' && (
        <p role="status">
          Institutional access is blocked.{' '}
          {snapshot?.revoked
            ? 'On-chain revocation is recorded.'
            : snapshot && !snapshot.exists
              ? 'No on-chain agreement was found.'
              : 'Refresh blockchain state and revoke on-chain to complete the public record.'}
        </p>
      )}
      <p>
        Expiry starts at sender approval. Review the agreement terms above before accepting an
        eligible agreement.
      </p>
      <button disabled={busy} onClick={() => void refreshState()}>
        Refresh blockchain state
      </button>{' '}
      {snapshot?.exists && !snapshot.matches && (
        <p role="alert">
          On-chain record does not match the institutional approval. Access must be denied.
        </p>
      )}
      {snapshot && session.role === 'sender' && (
        <>
          {permittedAction('create', application, snapshot) && (
            <button disabled={busy} onClick={() => void transact('create')}>
              Create agreement
            </button>
          )}{' '}
          {permittedAction('revoke', application, snapshot) && (
            <button disabled={busy} onClick={() => void transact('revoke')}>
              Revoke on-chain agreement
            </button>
          )}
        </>
      )}
      {snapshot &&
        session.role === 'receiver' &&
        !legacyTerms &&
        application.status === 'approved' &&
        snapshot.exists &&
        snapshot.matches &&
        !snapshot.expired &&
        !snapshot.revoked &&
        !snapshot.accepted && (
          <>
            <label style={{ display: 'block', margin: '8px 0' }}>
              <input
                type="checkbox"
                checked={consent}
                disabled={
                  busy ||
                  !snapshot.exists ||
                  !snapshot.matches ||
                  snapshot.expired ||
                  snapshot.revoked ||
                  snapshot.accepted ||
                  application.status !== 'approved'
                }
                onChange={(e) => setConsent(e.target.checked)}
              />{' '}
              I have reviewed and accept the exact agreement terms.
            </label>
            <button
              disabled={busy || !permittedAction('accept', application, snapshot)}
              onClick={() => void transact('accept')}
            >
              Accept agreement
            </button>{' '}
          </>
        )}
      {session.role === 'receiver' && (
        <button disabled={busy} onClick={() => void checkPermission()}>
          Check effective permission
        </button>
      )}
      {txHash && (
        <p>
          Transaction: <code>{txHash}</code>
          {txChain === 11155111 && (
            <>
              {' '}
              ·{' '}
              <a
                href={`https://sepolia.etherscan.io/tx/${txHash}`}
                target="_blank"
                rel="noreferrer"
              >
                View on Etherscan ↗
              </a>
            </>
          )}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {permission && <p role="status">{permission}</p>}
      {error && <p role="alert">{error}</p>}
      <AgreementEvidence api={api} id={id} />
      <section className="dp-recorded">
        <h4>Blockchain transaction history</h4>
        <p>
          Start near approval time to find the creation event, or search the latest blocks for
          recent activity. Each window covers at most 2,000 blocks. Search all relevant windows to
          inspect the lifecycle; a window with no events does not prove absence. Results are RPC
          observations, not proof of finality.
        </p>
        <div className="actions">
          <button disabled={busy} onClick={() => void scanEvents('approval')}>
            Search near approval
          </button>
          <button disabled={busy} onClick={() => void scanEvents('latest')}>
            Latest events
          </button>
        </div>
        <label>
          End block{' '}
          <input
            type="text"
            inputMode="numeric"
            value={scanEnd}
            onChange={(e) => setScanEnd(e.target.value)}
            disabled={busy}
          />
        </label>{' '}
        <button disabled={busy || !scanEnd.trim()} onClick={() => void scanEvents('end', scanEnd)}>
          Search block window
        </button>
        {explorerRegistry && (
          <p>
            <a href={explorerRegistry} target="_blank" rel="noreferrer">
              Inspect registry events on Etherscan ↗
            </a>
          </p>
        )}
        {eventError && <p role="alert">{eventError}</p>}
        {eventHistory && (
          <>
            <p>
              Blocks {eventHistory.start}–{eventHistory.end} · {eventHistory.events.length} event(s)
            </p>
            <button
              disabled={busy || eventHistory.start === 0}
              onClick={() => {
                const end = String(eventHistory.start - 1);
                setScanEnd(end);
                void scanEvents('end', end);
              }}
            >
              Search earlier blocks
            </button>
            <button
              disabled={busy || eventHistory.end >= eventHistory.latest}
              onClick={() => void scanEvents('start', String(eventHistory.end + 1))}
            >
              Search later blocks
            </button>
            {eventHistory.events.map((event) => (
              <div key={event.hash + ':' + event.index}>
                <strong>{event.name}</strong> · block {event.block}
                <p>
                  <code>{event.hash}</code>
                  {eventHistory.chainId === 11155111 && (
                    <>
                      {' '}
                      ·{' '}
                      <a
                        href={'https://sepolia.etherscan.io/tx/' + event.hash}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View transaction ↗
                      </a>
                    </>
                  )}
                </p>
              </div>
            ))}
          </>
        )}
      </section>
      <p>
        <small>
          On-chain state is a snapshot, not an access decision. Withdrawal, revocation and expiry
          deny future authorised requests, not previously obtained copies.
        </small>
      </p>
    </section>
  );
}
