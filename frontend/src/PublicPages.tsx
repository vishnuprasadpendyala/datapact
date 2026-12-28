import { useState } from 'react';
import { Link } from './navigation.js';
import {
  publications,
  publicationTopics,
  searchPublications,
  type PublicationOrder,
} from './research.js';

const steps = [
  ['Register a dataset', 'The Sender registers a dataset version and its fingerprint.'],
  ['Submit a request', 'The receiver specifies their purpose and requested access period.'],
  ['Review & approve', 'The Sender assesses the request and records a decision.'],
  ['Create & accept', 'Wallets record the agreement and acceptance on the blockchain.'],
  ['View research data', 'The backend checks permission before each read-only page.'],
];

export function Home() {
  return (
    <div className="public-wrap">
      <section className="hero">
        <div>
          <p className="eyebrow">Research data sharing</p>
          <h1>Share research data under agreed terms.</h1>
          <p className="lead">
            Manage requests, record access agreements on Ethereum and share research data through a
            controlled, read-only viewer.
          </p>
          <div className="actions">
            <Link to="/dashboard" className="btn primary">
              Sender
            </Link>
            <Link to="/receiver" className="btn">
              Receiver
            </Link>
          </div>
          <p className="muted">
            Research prototype for evaluating controlled access to registered datasets. Public
            source data remains accessible under its original licence.
          </p>
        </div>
        <section className="workflow">
          <h2>How sharing works</h2>
          <ol>
            {steps.map(([title, detail]) => (
              <li key={title}>
                <span>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </section>
      <section className="home-more">
        <h2>Explore DataPact</h2>
        <div className="three-grid">
          <Link to="/about" className="feature-card">
            <strong>How it works →</strong>
            <p>Understand the role of the institution, wallet and smart contract.</p>
          </Link>
          <Link to="/research" className="feature-card">
            <strong>Research & insights →</strong>
            <p>Explore published research on data governance and blockchain.</p>
          </Link>
          <Link to="/help" className="feature-card">
            <strong>Get started →</strong>
            <p>Learn how to authenticate, request and manage research access.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}

export function About() {
  return (
    <article className="reading public-wrap">
      <h1>About DataPact</h1>
      <p className="lead">
        Research data sharing with independently inspectable agreement records.
      </p>
      <h2>Institutional stewardship</h2>
      <p>
        The institution registers research datasets, reviews requests, approves defined terms and
        retains control of its off-chain repository. The receiver requests access and accepts
        matching terms with their designated wallet.
      </p>
      <h2>What the blockchain records</h2>
      <p>
        The registry records agreement identifiers, wallet addresses, dataset and terms
        fingerprints, expiry, acceptance and revocation. Readable terms, privacy assessments and
        dataset rows remain off-chain. A matching fingerprint supports integrity verification, not
        the truth or legal validity of an approval.
      </p>
      <h2>From request to access</h2>
      <ol className="process-list">
        {steps.map(([title, detail]) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
      <h2>What the system cannot do</h2>
      <p>
        Revocation, expiry and institutional withdrawal deny future authorised requests, not
        previously disclosed copies. Public source datasets remain available under their original
        licences. DataPact is a research prototype, not a fully decentralised repository.
      </p>
      <Link to="/research">Explore the supporting research →</Link>
    </article>
  );
}

export function Research() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('All topics');
  const [order, setOrder] = useState<PublicationOrder>('relevance');
  const results = searchPublications(query, topic, order);
  const reset = () => {
    setQuery('');
    setTopic('All topics');
    setOrder('relevance');
  };
  return (
    <div className="public-wrap research">
      <h1>Research &amp; insights</h1>
      <p className="lead">
        Explore the literature behind research data governance, verifiable records and smart
        contracts.
      </p>
      <div className="research-controls">
        <label>
          Search publications
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Title, author or keyword"
          />
        </label>
        <label>
          Topic
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            {['All topics', ...publicationTopics].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={order} onChange={(e) => setOrder(e.target.value as PublicationOrder)}>
            <option value="relevance">Curated order</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <button onClick={reset}>Reset filters</button>
      </div>
      <p className="muted" role="status">
        {results.length} of {publications.length} curated publications · Original source links open
        in a new tab.
      </p>
      <div className="research-list">
        {results.map((r) => (
          <article className="panel research-card" key={r.url}>
            <div className="publication-meta">
              <span>{r.topic}</span>
              <span>
                {r.year} · {r.kind}
              </span>
            </div>
            <h2>{r.title}</h2>
            <p className="muted">
              {r.authors} · {r.venue}
            </p>
            <p>{r.detail}</p>
            <div className="research-context">
              <strong>Relevance to DataPact</strong>
              <p>{r.relevance}</p>
            </div>
            <a
              className="publication-link"
              href={r.url}
              target="_blank"
              rel="noreferrer"
              aria-label={'Read ' + r.title + ' (opens in a new tab)'}
            >
              Read original publication ↗
            </a>
          </article>
        ))}
      </div>
      {!results.length && (
        <section className="panel">
          <h2>No matching publications</h2>
          <p>Try a different search or topic.</p>
          <button onClick={reset}>Show all publications</button>
        </section>
      )}
      <p className="muted research-note">
        This is a selected bibliography, not a live search of scholarly databases. Relevance notes
        describe how the work relates to DataPact; they are not claims of endorsement or implemented
        features.
      </p>
    </div>
  );
}

export function Help() {
  return (
    <article className="reading public-wrap">
      <h1>Help centre</h1>
      <p className="lead">Get started with DataPact.</p>
      <h2>For receivers</h2>
      <ol>
        <li>
          Open the <Link to="/receiver">Receiver dashboard</Link> and sign in with your receiver
          wallet in MetaMask. Choose Explore datasets.
        </li>
        <li>Choose a registered dataset and submit a research purpose and access duration.</li>
        <li>
          Open <Link to="/receiver/agreements">My agreements</Link> after approval, refresh
          blockchain state, review the exact terms and accept the agreement in your wallet.
        </li>
        <li>Check effective permission and view the protected dataset in pages.</li>
      </ol>
      <h2>For senders</h2>
      <ol>
        <li>
          Open the <Link to="/dashboard">Sender dashboard</Link> and sign in with your sender
          wallet.
        </li>
        <li>
          Register the prepared datasets, open an application and complete its privacy assessment.
        </li>
        <li>After approval, open Agreements, refresh blockchain state and create the agreement.</li>
        <li>
          Withdraw institutional approval or revoke an on-chain agreement when future sharing should
          end.
        </li>
      </ol>
      <h2>Troubleshooting</h2>
      <details>
        <summary>Authentication fails</summary>
        <p>
          Check that MetaMask is installed and unlocked, the correct wallet is selected, and the
          backend is running. Wallet or network changes invalidate the session. Use Switch wallet /
          role, select the other account in MetaMask and sign in again. For simultaneous sessions,
          use separate browser profiles with their own wallets.
        </p>
      </details>
      <details>
        <summary>Agreement not found or network error</summary>
        <p>
          Use the configured chain and wallet. Refresh the agreement state. Do not retry a submitted
          transaction until its outcome is known.
        </p>
      </details>
      <details>
        <summary>Access denied</summary>
        <p>
          Access requires a valid approval, matching terms and dataset fingerprints, acceptance and
          an unexpired, unrevoked agreement. A failed verification denies access.
        </p>
      </details>
      <Link to="/support">More support →</Link>
    </article>
  );
}

export function Support() {
  return (
    <article className="reading public-wrap">
      <h1>Support</h1>
      <p className="lead">Find help with your research data access.</p>
      <h2>Access and agreement questions</h2>
      <p>
        Contact the institution administering your agreement through your existing research contact.
        Provide the agreement ID, the operation attempted and the error message, not your session
        token or private key.
      </p>
      <h2>Technical issues</h2>
      <p>
        Review the troubleshooting guide and check the configured wallet and network. Never share
        your recovery phrase, private keys or authentication signatures.
      </p>
      <Link to="/help" className="btn primary">
        Open help centre
      </Link>
    </article>
  );
}
