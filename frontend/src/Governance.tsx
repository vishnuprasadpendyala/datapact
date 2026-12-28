import { useState, type ReactNode } from 'react';
import type { Api, Application, Dataset, Session, Run } from './types.js';
import './dashboard.css';
import { Link } from './navigation.js';
import { RecordsEmpty } from './RecordsPanel.js';

const fields = ['purpose', 'minimisation', 'risks', 'safeguards', 'rationale'] as const;

type AssessmentField = (typeof fields)[number];
type Decision = 'approved' | 'rejected' | 'withdrawn';
type Review = { decision: string; assessment: string; reviewed_at: number };

const fieldLabels: Record<AssessmentField, string> = {
  purpose: 'Purpose',
  minimisation: 'Data minimisation',
  risks: 'Risks',
  safeguards: 'Safeguards',
  rationale: 'Rationale',
};

const decisionLabels: Record<Decision, string> = {
  approved: 'Approve',
  rejected: 'Reject',
  withdrawn: 'Withdraw approval',
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function AssessmentDetails({ value }: { value?: string | null }) {
  if (!value) return null;

  let assessment: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return <p>Assessment could not be displayed.</p>;
    }
    assessment = parsed as Record<string, unknown>;
  } catch {
    return <p>Assessment could not be displayed.</p>;
  }

  const availableFields = fields.filter((field) => typeof assessment[field] === 'string');
  if (!availableFields.length) return <p>No assessment details available.</p>;

  return (
    <dl>
      {availableFields.map((field) => (
        <div key={field}>
          <dt>
            <strong>{fieldLabels[field]}</strong>
          </dt>
          <dd style={{ whiteSpace: 'pre-wrap' }}>{String(assessment[field])}</dd>
        </div>
      ))}
    </dl>
  );
}

function ActionError({ message }: { message: string }) {
  return message ? <p role="alert">{message}</p> : null;
}

export function ApplicationForm({
  datasets,
  api,
  refresh,
  run,
}: {
  datasets: Dataset[];
  api: Api;
  refresh: () => Promise<void>;
  run: Run;
}) {
  const [dataset, setDataset] = useState('');
  const [purpose, setPurpose] = useState('');
  const [duration, setDuration] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const valid =
    datasets.some((d) => d.id === dataset) &&
    !!purpose.trim() &&
    Number.isInteger(duration) &&
    duration >= 1 &&
    duration <= 30;

  const submit = run(async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError('');
    let saved = false;
    try {
      await api('applications', { dataset, purpose, duration });
      saved = true;
      setPurpose('');
      await refresh();
    } catch (error) {
      setError(
        saved
          ? `Application submitted, but refresh failed: ${errorMessage(error)}`
          : errorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  });

  return (
    <section className="dp-apply" aria-busy={busy}>
      <h2>Request research access</h2>
      <p>
        Describe the intended research purpose. Do not enter names, emails or personal information.
        Duration starts at sender approval, not acceptance.
      </p>
      <label>
        Dataset{' '}
        <select value={dataset} onChange={(e) => setDataset(e.target.value)} disabled={busy}>
          <option value="">Choose a registered dataset</option>
          {datasets.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
      </label>{' '}
      <label>
        Purpose{' '}
        <input
          value={purpose}
          maxLength={1000}
          placeholder="Intended research purpose"
          onChange={(e) => setPurpose(e.target.value)}
          disabled={busy}
        />
      </label>{' '}
      <label>
        Duration (days){' '}
        <input
          type="number"
          min="1"
          max="30"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          disabled={busy}
        />
      </label>{' '}
      <button disabled={busy || !valid} onClick={submit}>
        Submit request
      </button>
      <ActionError message={error} />
    </section>
  );
}

export function ReviewPanel({
  application: a,
  api,
  refresh,
  run,
  onAgreementPage = false,
}: {
  application: Application;
  api: Api;
  refresh: () => Promise<void>;
  run: Run;
  onAgreementPage?: boolean;
}) {
  const [assessment, setAssessment] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Review[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = (page: number) =>
    run(async () => {
      if (busy) return;
      setBusy(true);
      setError('');
      try {
        const rows = await api<Review[]>(`applications/${a.id}/reviews?offset=${page}`);
        setHistory(rows);
        setOffset(page);
      } catch (error) {
        setError(errorMessage(error));
      } finally {
        setBusy(false);
      }
    });

  const decisions: Decision[] =
    a.status === 'pending'
      ? ['approved', 'rejected']
      : a.status === 'approved'
        ? ['withdrawn']
        : [];
  const requiredFields: readonly AssessmentField[] =
    a.status === 'approved' ? ['rationale'] : fields;

  const validAssessment = requiredFields.every((field) => {
    const value = assessment[field] || '';
    return value.trim().length > 0 && value.length <= 400;
  });

  const review = (decision: Decision) =>
    run(async () => {
      if (busy || !validAssessment || !decisions.includes(decision)) return;
      setBusy(true);
      setError('');
      let saved = false;
      try {
        await api(`applications/${a.id}/review`, { decision, assessment });
        saved = true;
        setAssessment({});
        setHistory(null);
        setOffset(0);
        await refresh();
      } catch (error) {
        setError(
          saved ? `Review saved, but refresh failed: ${errorMessage(error)}` : errorMessage(error)
        );
      } finally {
        setBusy(false);
      }
    });

  return (
    <section aria-busy={busy}>
      {a.status === 'withdrawn' && (
        <p role="status">
          Institutional access is blocked.{' '}
          {onAgreementPage ? (
            'Check the blockchain agreement below and revoke if needed.'
          ) : (
            <>
              Open <Link to="/dashboard/agreements">Agreements</Link> to verify the on-chain state
              and revoke if needed.
            </>
          )}
        </p>
      )}
      <button disabled={busy} onClick={load(0)}>
        Review history
      </button>
      {history !== null && (
        <section>
          <h4>Review history</h4>
          <button disabled={busy || offset === 0} onClick={load(Math.max(0, offset - 20))}>
            Previous reviews
          </button>{' '}
          <button disabled={busy || history.length < 20} onClick={load(offset + 20)}>
            Next reviews
          </button>
          {history.length === 0 && <p>No reviews on this page.</p>}
          {history.map((r, index) => (
            <div key={offset + index} style={{ borderTop: '1px solid var(--line)', marginTop: 12 }}>
              <p>
                <strong>{r.decision}</strong> | {new Date(r.reviewed_at * 1000).toISOString()}
              </p>
              <AssessmentDetails value={r.assessment} />
            </div>
          ))}
        </section>
      )}
      {decisions.length > 0 && (
        <>
          <div>
            <h4>{a.status === 'approved' ? 'Withdrawal rationale' : 'Privacy assessment'}</h4>
            <p>Assess the requested access. Do not enter personal information.</p>
            {requiredFields.map((field) => (
              <label key={field} style={{ display: 'block' }}>
                {fieldLabels[field]}{' '}
                <textarea
                  value={assessment[field] || ''}
                  maxLength={400}
                  onChange={(e) => setAssessment((old) => ({ ...old, [field]: e.target.value }))}
                  disabled={busy}
                />
              </label>
            ))}
          </div>
          {decisions.map((decision) => (
            <button
              key={decision}
              disabled={busy || !validAssessment}
              onClick={review(decision)}
              style={{ marginRight: 8 }}
            >
              {decisionLabels[decision]}
            </button>
          ))}
        </>
      )}
      <ActionError message={error} />
    </section>
  );
}

const statuses = ['pending', 'approved', 'rejected', 'withdrawn'] as const;
type StatusFilter = 'all' | Application['status'];
const statusLabels: Record<StatusFilter, string> = {
  all: 'All',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};
const termLabels: Record<string, string> = {
  id: 'Agreement ID',
  dataset: 'Dataset',
  version: 'Dataset version',
  datasetHash: 'Dataset SHA-256',
  receiver: 'Receiver wallet',
  chainId: 'Chain ID',
  contract: 'Registry address',
  expiry: 'Expiry (Unix seconds / UTC)',
  purpose: 'Research purpose',
  conditions: 'Access conditions',
  commitmentVersion: 'Commitment version',
};

/** A readable view of the stored terms; the original fingerprinted string is untouched. */
function AgreementTerms({ value }: { value?: string | null }) {
  if (!value) return null;
  let terms: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      terms = parsed as Record<string, unknown>;
    }
  } catch {
    /* The exact stored value remains available for inspection. */
  }

  return (
    <section className="dp-terms">
      <h3>Agreement terms</h3>
      {terms ? (
        <dl className="dp-term-grid">
          {Object.entries(terms)
            .filter(([key]) => key !== 'salt')
            .map(([key, entry]) => {
              const date =
                key === 'expiry' && typeof entry === 'number' ? new Date(entry * 1000) : null;
              const display =
                key === 'commitmentVersion' && entry === 2
                  ? '2 (salted terms)'
                  : typeof entry === 'string'
                    ? entry
                    : JSON.stringify(entry);
              return (
                <div key={key}>
                  <dt>{Object.hasOwn(termLabels, key) ? termLabels[key] : key}</dt>
                  <dd>
                    {display}
                    {date && Number.isFinite(date.getTime()) ? ` (${date.toISOString()})` : ''}
                  </dd>
                </div>
              );
            })}
        </dl>
      ) : (
        <p role="alert">Terms could not be formatted. Inspect the exact stored terms below.</p>
      )}
      <details>
        <summary>Confidential exact terms (JSON, including verification salt if present)</summary>
        <p>Do not publish the exact terms or salt. Share only with authorised verifiers.</p>
        <pre>{value}</pre>
      </details>
    </section>
  );
}

export function ApplicationList({
  applications,
  session,
  api,
  refresh,
  run,
  children,
  listMode = 'all',
  datasetTitles = {},
  showEmpty = true,
}: {
  applications: Application[];
  session: Session;
  api: Api;
  refresh: () => Promise<void>;
  run: Run;
  children?: (a: Application, expanded: boolean) => ReactNode;
  listMode?: 'all' | 'agreements' | 'pending';
  showEmpty?: boolean;
  datasetTitles?: Record<string, string>;
}) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filters: StatusFilter[] =
    listMode === 'agreements'
      ? ['all', 'approved', 'withdrawn']
      : listMode === 'pending'
        ? ['all']
        : ['all', ...statuses];
  const visible = (a: Application) => filter === 'all' || a.status === filter;
  const count = (status: StatusFilter) =>
    status === 'all' ? applications.length : applications.filter((a) => a.status === status).length;

  return (
    <section
      className="dp-applications"
      aria-label={
        listMode === 'agreements'
          ? 'Agreements'
          : listMode === 'pending'
            ? 'Pending privacy reviews'
            : 'Access applications'
      }
    >
      {listMode === 'pending' ? (
        <p className="records-queue-count muted">
          {applications.length} pending request{applications.length === 1 ? '' : 's'} on this page
        </p>
      ) : (
        <>
          <div className="dp-filters" role="group" aria-label="Filter applications on this page">
            {filters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
              >
                {statusLabels[status]} ({count(status)})
              </button>
            ))}
          </div>
          <p className="dp-muted records-filter-note">
            Filters and counts apply to the current page.
          </p>
        </>
      )}
      {showEmpty && !applications.some(visible) && (
        <RecordsEmpty
          title={
            listMode === 'pending'
              ? 'No pending reviews on this page'
              : listMode === 'agreements'
                ? 'No matching agreements on this page'
                : 'No matching applications on this page'
          }
          description={
            filter !== 'all'
              ? 'Try another status filter or page.'
              : listMode === 'pending'
                ? 'Access requests awaiting assessment appear here.'
                : listMode === 'agreements'
                  ? 'Approved and withdrawn applications appear here.'
                  : 'Submitted access requests appear here.'
          }
        />
      )}
      {applications.map((a) => {
        const expanded = expandedId === a.id;
        return (
          <article key={a.id} className="dp-card" hidden={!visible(a)}>
            <button
              type="button"
              className="dp-card-heading"
              aria-expanded={expanded}
              aria-controls={`details-${a.id}`}
              onClick={() => setExpandedId(expanded ? null : a.id)}
            >
              <span className="dp-card-description">
                <strong className="dp-dataset">{datasetTitles[a.dataset] ?? a.dataset}</strong>
                <span className="dp-purpose">{a.purpose}</span>
                <span className="dp-muted">
                  {a.duration} day(s) from approval | ID: {a.id.slice(0, 10)}…{a.id.slice(-6)}
                </span>
              </span>
              <span className={`dp-status dp-status-${a.status}`}>{statusLabels[a.status]}</span>
              <span aria-hidden="true">{expanded ? '−' : '+'}</span>
            </button>
            {/* Keep children mounted while collapsed or filtered, preserving drafts and pending operations. */}
            <div className="dp-card-body" id={`details-${a.id}`} hidden={!expanded}>
              {session.role === 'sender' && (
                <>
                  {a.assessment && (
                    <details className="dp-recorded">
                      <summary>Recorded privacy assessment</summary>
                      <AssessmentDetails value={a.assessment} />
                    </details>
                  )}
                  <ReviewPanel
                    onAgreementPage={listMode === 'agreements'}
                    application={a}
                    api={api}
                    refresh={refresh}
                    run={run}
                  />
                </>
              )}
              <AgreementTerms value={a.terms} />
              {children?.(a, expanded && visible(a))}
            </div>
          </article>
        );
      })}
    </section>
  );
}
