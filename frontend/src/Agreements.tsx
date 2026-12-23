import { useRef, useState } from 'react';
import { BrowserProvider, Contract, Interface, ZeroAddress, getAddress, isError, sha256, toUtf8Bytes } from 'ethers';
import { walletProvider } from './useAuthentication.js';
import type { Api, Application, Dataset, Session } from './types.js';

type Deployment = { sender: string; receiver: string; chainId: number; contract: string; codeHash: string };
type Binding = { id: string; datasetHash: string; termsHash: string; expiry: number; receiver: string; chainId: number; contract: string };
type Snapshot = { exists: boolean; accepted: boolean; revoked: boolean; expired: boolean; matches: boolean };
type Action = 'create' | 'accept' | 'revoke';
const fingerprint = /^0x[0-9a-f]{64}$/;
const conditions = 'Read-only research access; no redistribution; future access may be withdrawn.';
const publicTerms = 'Read-only access through DataPact; future platform access may be withdrawn. Public source data remains available under its original licence; cite the World Bank and data providers.';
const hash = (value: string) => sha256(toUtf8Bytes(value));
const registry = new Interface([
  'function sender() view returns (address)',
  'function receiver() view returns (address)',
  'function getAgreement(bytes32 agreementId) view returns (tuple(address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry, bool accepted, bool revoked))',
  'function createAgreement(bytes32 agreementId, address receiver_, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)',
  'function acceptAgreement(bytes32 agreementId, bytes32 termsHash)',
  'function revokeAgreement(bytes32 agreementId)',
  'error AgreementNotFound()',
  'error InvalidWallets()', 'error Unauthorised()', 'error InvalidParameters()',
  'error AgreementAlreadyExists()', 'error InvalidAgreementState()', 'error TermsMismatch()',
]);

// Reconstruct the commitment independently before requesting a wallet signature.
function approvedBinding(a: Application, d: Dataset, config: Deployment): Binding {
  if (!a.binding || !a.terms || !fingerprint.test(a.id) || !fingerprint.test(d.digest) ||
    a.receiver !== config.receiver || a.dataset !== d.id || !['approved', 'withdrawn'].includes(a.status)) {
    throw Error('A matching institutional approval is required.');
  }
  const b = JSON.parse(a.binding) as Binding;
  if (!b || !Number.isSafeInteger(b.expiry) || b.expiry <= 0) throw Error('Invalid approval expiry.');
  const terms = JSON.stringify({
    id: a.id, dataset: a.dataset, version: d.version, datasetHash: d.digest,
    receiver: config.receiver, chainId: config.chainId, contract: config.contract,
    expiry: b.expiry, purpose: a.purpose, conditions: d.version === 'public-1' ? publicTerms : conditions,
  });
  const expected: Binding = {
    id: a.id, datasetHash: d.digest, termsHash: hash(terms), expiry: b.expiry,
    receiver: config.receiver, chainId: config.chainId, contract: config.contract,
  };
  if (a.terms !== terms || a.binding !== JSON.stringify(expected)) throw Error('Approval or terms fingerprint mismatch.');
  return expected;
}

function message(error: unknown) {
  if (isError(error, 'ACTION_REJECTED')) return 'Transaction rejected in MetaMask.';
  if (isError(error, 'CALL_EXCEPTION')) return 'The contract rejected this operation. Refresh the agreement state.';
  if (isError(error, 'TIMEOUT')) return 'Confirmation timed out. Check MetaMask and refresh before retrying.';
  return error instanceof Error ? error.message : 'Operation failed.';
}

/**
 * Displays agreement evidence and submits explicit, role-specific wallet transactions.
 * @remarks The displayed blockchain snapshot guides UI actions but is not an
 * authorisation decision. Only the backend decides effective repository access.
 */
export function AgreementPanel({ application, session, api, assertSession, refresh }: {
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
    if (!Array.isArray(accounts) || typeof accounts[0] !== 'string' || getAddress(accounts[0]) !== session.wallet) {
      throw Error('Select the authenticated wallet in MetaMask and sign in again.');
    }
  }

  async function inspect() {
    assertSession(session);
    const [config, a, datasets] = await Promise.all([
      api<Deployment>('config'), api<Application>(`applications/${id}`), api<Dataset[]>('datasets'),
    ]);
    if (![31337, 11155111].includes(config.chainId) || !fingerprint.test(config.codeHash) ||
      getAddress(config.contract) === ZeroAddress || config.sender === config.receiver ||
      session.wallet !== config[session.role]) throw Error('Invalid deployment configuration.');
    if (a.id !== id || a.binding !== application.binding || a.terms !== application.terms || a.status !== application.status) {
      throw Error('The application changed. Refresh the dashboard before continuing.');
    }
    const d = datasets.find(item => item.id === a.dataset);
    if (!d) throw Error('Registered dataset not found.');
    const b = approvedBinding(a, d, config);
    await walletCheck(config);
    const provider = new BrowserProvider(walletProvider());
    const code = await provider.getCode(config.contract);
    if (code === '0x' || hash(code.toLowerCase()) !== config.codeHash) throw Error('Registry bytecode fingerprint mismatch.');
    const contract = new Contract(config.contract, registry, provider);
    const [sender, receiver, block] = await Promise.all([contract.sender(), contract.receiver(), provider.getBlock('latest')]);
    if (getAddress(sender) !== config.sender || getAddress(receiver) !== config.receiver || !block) {
      throw Error('Registry roles or blockchain state could not be verified.');
    }
    const expired = block.timestamp >= b.expiry || Math.floor(Date.now() / 1000) >= b.expiry;
    let state: Snapshot;
    try {
      const record = await contract.getAgreement(id);
      state = {
        exists: true, accepted: record.accepted === true, revoked: record.revoked === true, expired,
        matches: getAddress(record.receiver) === b.receiver && record.datasetHash === b.datasetHash &&
          record.termsHash === b.termsHash && record.expiry === BigInt(b.expiry),
      };
    } catch (error) {
      // A transport failure is never interpreted as an absent agreement.
      if (!isError(error, 'CALL_EXCEPTION') || error.data !== registry.getError('AgreementNotFound')?.selector) throw error;
      state = { exists: false, accepted: false, revoked: false, expired, matches: false };
    }
    await walletCheck(config);
    return { a, b, config, provider, contract, state };
  }

  async function execute(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true); setError(''); setNotice(''); setPermission('');
    try { await work(); }
    catch (error) { setSnapshot(null); setError(message(error)); }
    finally { lock.current = false; setBusy(false); }
  }

  function permittedAction(action: Action, a: Application, state: Snapshot) {
    if (action === 'create') return session.role === 'sender' && a.status === 'approved' && !state.exists && !state.expired;
    if (action === 'accept') return session.role === 'receiver' && a.status === 'approved' && state.exists && state.matches && !state.accepted && !state.revoked && !state.expired && consent;
    // Withdrawal and revocation are independent. Revocation is allowed even after expiry.
    return session.role === 'sender' && state.exists && !state.revoked;
  }

  function transact(action: Action) {
    return execute(async () => {
      setSnapshot(null); setTxHash('');
      const { a, b, config, provider, contract, state } = await inspect();
      if (!permittedAction(action, a, state)) throw Error('This action is not permitted in the current agreement state.');
      const signer = await provider.getSigner(session.wallet);
      const connected = contract.connect(signer) as Contract;
      // Re-read the approval after network queries and before asking MetaMask to sign.
      const fresh = await api<Application>(`applications/${id}`);
      if (fresh.status !== a.status || fresh.binding !== a.binding || fresh.terms !== a.terms) throw Error('Approval changed; refresh the application.');
      await walletCheck(config);
      const tx = action === 'create'
        ? await connected.createAgreement(b.id, b.receiver, b.datasetHash, b.termsHash, b.expiry)
        : action === 'accept' ? await connected.acceptAgreement(b.id, b.termsHash)
          : await connected.revokeAgreement(b.id);
      setTxHash(tx.hash);
      setTxChain(config.chainId);
      setNotice('Transaction submitted. Waiting for confirmation.');
      const receipt = await provider.waitForTransaction(tx.hash, 1, 120000);
      if (!receipt || receipt.status !== 1) throw Error('Transaction was not confirmed successfully. Check MetaMask before retrying.');
      setNotice('Transaction confirmed.');
      setConsent(false);
      await refresh();
      setSnapshot((await inspect()).state);
    });
  }

  function checkPermission() {
    return execute(async () => {
      assertSession(session);
      try {
        const result = await api<{ permitted: boolean }>(`permission/${id}`);
        assertSession(session);
        setPermission(result.permitted === true ? 'Backend permitted access at the time of this check.' : 'Backend did not permit access.');
      } catch (error) {
        assertSession(session);
        if (error instanceof Error && error.message === 'Request denied: 403') {
          setPermission('Backend denied access. One or more required conditions failed.');
        } else {
          setPermission('Permission could not be verified. Access must remain denied.');
        }
      }
    });
  }

  const stateLabel = !snapshot ? 'Not checked' : !snapshot.exists ? 'Not created' : snapshot.revoked ? 'Revoked' : snapshot.expired ? 'Expired' : snapshot.accepted ? 'Accepted' : 'Created, awaiting acceptance';
  return (
    <section aria-busy={busy} style={{ borderTop: '1px solid #ccc', marginTop: 16, paddingTop: 12 }}>
      <h3>Blockchain agreement</h3>
      <p>Institutional approval: <strong>{application.status}</strong> | On-chain state: <strong>{stateLabel}</strong></p>
      <p>Agreement ID: <code>{id}</code></p>
      <p>Expiry starts at sender approval. Review the agreement terms above before accepting an eligible agreement.</p>
      <button disabled={busy} onClick={() => void execute(async () => { setSnapshot(null); setSnapshot((await inspect()).state); })}>Refresh blockchain state</button>{' '}
      {snapshot?.exists && !snapshot.matches && <p role="alert">On-chain record does not match the institutional approval. Access must be denied.</p>}
      {snapshot && session.role === 'sender' && <>
        {permittedAction('create', application, snapshot) && (
          <button disabled={busy} onClick={() => void transact('create')}>Create agreement</button>
        )}{' '}
        {permittedAction('revoke', application, snapshot) && (
          <button disabled={busy} onClick={() => void transact('revoke')}>Revoke on-chain agreement</button>
        )}
      </>}
      {snapshot && session.role === 'receiver' &&
        application.status === 'approved' && snapshot.exists && snapshot.matches &&
        !snapshot.expired && !snapshot.revoked && !snapshot.accepted && <>
          <label style={{ display: 'block', margin: '8px 0' }}><input type="checkbox" checked={consent} disabled={busy || !snapshot.exists || !snapshot.matches || snapshot.expired || snapshot.revoked || snapshot.accepted || application.status !== 'approved'} onChange={e => setConsent(e.target.checked)} /> I have reviewed and accept the exact agreement terms.</label>
          <button disabled={busy || !permittedAction('accept', application, snapshot)} onClick={() => void transact('accept')}>Accept agreement</button>{' '}
        </>}
      {session.role === 'receiver' && <button disabled={busy} onClick={() => void checkPermission()}>Check effective permission</button>}
      {txHash && <p>Transaction: <code>{txHash}</code>{txChain === 11155111 && <> · <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noreferrer">View on Etherscan ↗</a></>}</p>}
      {notice && <p role="status">{notice}</p>}
      {permission && <p role="status">{permission}</p>}
      {error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
      <p><small>On-chain state is a snapshot, not an access decision. Withdrawal, revocation and expiry deny future authorised requests, not previously obtained copies.</small></p>
    </section>
  );
}
