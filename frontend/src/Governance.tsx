import { useState, type ReactNode } from 'react';
import type { Api, Application, Dataset, Session, Run } from './types.js';

const fields = [
  'purpose',
  'minimisation',
  'risks',
  'safeguards',
  'rationale',
] as const;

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

  const availableFields = fields.filter(
    field => typeof assessment[field] === 'string',
  );
  if (!availableFields.length) return <p>No assessment details available.</p>;

  return (
    <dl>
      {availableFields.map(field => (
        <div key={field}>
          <dt><strong>{fieldLabels[field]}</strong></dt>
          <dd style={{ whiteSpace: 'pre-wrap' }}>{String(assessment[field])}</dd>
        </div>
      ))}
    </dl>
  );
}

function ActionError({ message }: { message: string }) {
  return message ? (
    <p role="alert" style={{ color: '#b42318', overflowWrap: 'anywhere' }}>
      {message}
    </p>
  ) : null;
}

export function ApplicationForm({ datasets, api, refresh, run }: {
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

  const valid = datasets.some(d => d.id === dataset)
    && !!purpose.trim()
    && Number.isInteger(duration)
    && duration >= 1
    && duration <= 30;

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
      setError(saved
        ? `Application submitted, but refresh failed: ${errorMessage(error)}`
        : errorMessage(error));
    } finally {
      setBusy(false);
    }
  });

  return (
    <section aria-busy={busy}>
      <h2>Apply</h2>
      <p>
        Use synthetic purposes only. Do not enter names, emails or real personal
        information. Duration starts at sender approval, not acceptance.
      </p>
      <label>
        Dataset{' '}
        <select value={dataset} onChange={e => setDataset(e.target.value)} disabled={busy}>
          <option value="">Choose a registered dataset</option>
          {datasets.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
      </label>{' '}
      <label>
        Purpose{' '}
        <input
          value={purpose}
          maxLength={1000}
          placeholder="Synthetic research purpose"
          onChange={e => setPurpose(e.target.value)}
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
          onChange={e => setDuration(Number(e.target.value))}
          disabled={busy}
        />
      </label>{' '}
      <button disabled={busy || !valid} onClick={submit}>Submit</button>
      <ActionError message={error} />
    </section>
  );
}

export function ReviewPanel({ application: a, api, refresh, run }: {
  application: Application;
  api: Api;
  refresh: () => Promise<void>;
  run: Run;
}) {
  const [assessment, setAssessment] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Review[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = (page: number) => run(async () => {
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

  const decisions: Decision[] = a.status === 'pending'
    ? ['approved', 'rejected']
    : a.status === 'approved' ? ['withdrawn'] : [];
  const requiredFields: readonly AssessmentField[] = a.status === 'approved'
    ? ['rationale']
    : fields;

  const review = (decision: Decision) => run(async () => {
    if (busy) return;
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
      setError(saved
        ? `Review saved, but refresh failed: ${errorMessage(error)}`
        : errorMessage(error));
    } finally {
      setBusy(false);
    }
  });

  return (
    <section aria-busy={busy}>
      <button disabled={busy} onClick={load(0)}>Review history</button>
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
            <div key={offset + index} style={{ borderTop: '1px solid #ccc', marginTop: 12 }}>
              <p><strong>{r.decision}</strong> | {new Date(r.reviewed_at * 1000).toISOString()}</p>
              <AssessmentDetails value={r.assessment} />
            </div>
          ))}
        </section>
      )}
      {decisions.length > 0 && (
        <>
          <div>
            <h4>{a.status === 'approved' ? 'Withdrawal rationale' : 'Privacy assessment'}</h4>
            <p>Synthetic assessment only; do not enter personal information.</p>
            {requiredFields.map(field => (
              <label key={field} style={{ display: 'block' }}>
                {fieldLabels[field]}{' '}
                <textarea
                  value={assessment[field] || ''}
                  maxLength={400}
                  onChange={e => setAssessment(old => ({ ...old, [field]: e.target.value }))}
                  disabled={busy}
                />
              </label>
            ))}
          </div>
          {decisions.map(decision => (
            <button
              key={decision}
              disabled={busy}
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

export function ApplicationList({ applications, session, api, refresh, run, children }: {
  applications: Application[];
  session: Session;
  api: Api;
  refresh: () => Promise<void>;
  run: Run;
  children?: (a: Application) => ReactNode;
}) {
  return (
    <>
      {applications.map(a => (
        <article key={a.id} style={{ border: '1px solid #aaa', padding: 12, margin: '12px 0', overflowWrap: 'anywhere' }}>
          <p>{a.dataset} | {a.status} | {a.purpose} | {a.duration} day(s) from approval</p>
          {session.role === 'sender' && (
            <>
              {a.assessment && (
                <section>
                  <h3>Recorded privacy assessment</h3>
                  <AssessmentDetails value={a.assessment} />
                </section>
              )}
              <ReviewPanel application={a} api={api} refresh={refresh} run={run} />
            </>
          )}
          <p>{a.terms}</p>
          {children?.(a)}
        </article>
      ))}
    </>
  );
}
