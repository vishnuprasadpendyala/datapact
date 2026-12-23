import { useState } from 'react';
import { Link } from './navigation.js';

const steps = [
  ['Register a dataset', 'The institution records a dataset version and its fingerprint.'],
  ['Submit a request', 'The receiver specifies their purpose and requested access period.'],
  ['Review & approve', 'The institution assesses the request and records its decision.'],
  ['Create & accept', 'Wallets record the agreement and acceptance on the blockchain.'],
  ['View research data', 'The backend checks permission before each read-only page.'],
];

export function Home() {
  return <div className="public-wrap">
    <section className="hero">
      <div>
        <p className="eyebrow">Research data sharing</p>
        <h1>Share research data under agreed terms.</h1>
        <p className="lead">Connect senders and receivers through transparent access agreements, verified records and controlled access to research data.</p>
        <div className="actions"><Link to="/dashboard" className="btn primary">Sender</Link><Link to="/receiver" className="btn">Receiver</Link></div>
        <p className="muted">An academic research prototype using public, non-personal datasets in its demonstration.</p>
      </div>
      <section className="workflow">
        <h2>How sharing works</h2>
        <ol>{steps.map(([title, detail]) => <li key={title}><span><strong>{title}</strong><small>{detail}</small></span></li>)}</ol>
      </section>
    </section>
    <section className="home-more"><h2>Explore DataPact</h2><div className="three-grid">
      <Link to="/about" className="feature-card"><strong>How it works →</strong><p>Understand the role of the institution, wallet and smart contract.</p></Link>
      <Link to="/research" className="feature-card"><strong>Research & insights →</strong><p>Explore published research on data governance and blockchain.</p></Link>
      <Link to="/help" className="feature-card"><strong>Get started →</strong><p>Learn how to authenticate, request and manage research access.</p></Link>
    </div></section>
  </div>;
}

export function About() {
  return <article className="reading public-wrap">
    <h1>About DataPact</h1><p className="lead">Research data sharing with independently inspectable agreement records.</p>
    <h2>Institutional stewardship</h2><p>The institution registers research datasets, reviews requests, approves defined terms and retains control of its off-chain repository. The receiver requests access and accepts matching terms with their designated wallet.</p>
    <h2>What the blockchain records</h2><p>The registry records agreement identifiers, wallet addresses, dataset and terms fingerprints, expiry, acceptance and revocation. Readable terms, privacy assessments and dataset rows remain off-chain. A matching fingerprint supports integrity verification, not the truth or legal validity of an approval.</p>
    <h2>From request to access</h2><ol className="process-list">{steps.map(([title, detail]) => <li key={title}><strong>{title}</strong><p>{detail}</p></li>)}</ol>
    <h2>What the system cannot do</h2><p>Revocation, expiry and institutional withdrawal deny future authorised requests, not previously disclosed copies. Public source datasets remain available under their original licences. DataPact is a research prototype, not a fully decentralised repository.</p>
    <Link to="/research">Explore the supporting research →</Link>
  </article>;
}

const research = [
  { topic: 'Blockchain', year: '2018', title: 'Do You Need a Blockchain?', authors: 'Karl Wüst and Arthur Gervais', venue: 'Crypto Valley Conference on Blockchain Technology', detail: 'A method for deciding whether blockchain is appropriate for a use case, including comparisons with conventional trusted systems.', relevance: 'Frames the trade-off between independent verification and institutional trust.', url: 'https://doi.org/10.1109/CVCBT.2018.00011' },
  { topic: 'Smart contracts', year: '2018', title: 'Enforceable Data Sharing Agreements Using Smart Contracts', authors: 'Kevin Liu, Harsh Desai, Lalana Kagal and Murat Kantarcioglu', venue: 'arXiv preprint', detail: 'Proposes a framework for representing data-sharing agreement parameters in smart contracts and managing their enforcement.', relevance: 'Provides context for recording agreed terms; DataPact does not implement the paper’s punishment mechanism.', url: 'https://arxiv.org/abs/1804.10645' },
  { topic: 'Data governance', year: '2016', title: 'The FAIR Guiding Principles for scientific data management and stewardship', authors: 'Mark D. Wilkinson et al.', venue: 'Scientific Data', detail: 'Introduces principles for making research data findable, accessible, interoperable and reusable.', relevance: 'Supports the use of descriptive dataset metadata and provenance; FAIR does not mean unrestricted access.', url: 'https://doi.org/10.1038/sdata.2016.18' },
];

export function Research() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('All topics');
  const results = research.filter(r => (topic === 'All topics' || r.topic === topic) && [r.title,r.authors,r.topic,r.detail].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="public-wrap research">
    <h1>Research & insights</h1><p className="lead">Explore the published literature behind responsible research data sharing, smart contracts and independent verification.</p>
    <div className="research-controls"><label>Search articles<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Title, author or keyword" /></label><label>Topic<select value={topic} onChange={e => setTopic(e.target.value)}>{['All topics', ...research.map(r => r.topic)].map(t => <option key={t}>{t}</option>)}</select></label></div>
    <p className="muted">{results.length} of {research.length} curated references · Links open the original publication.</p>
    <div className="research-list">{results.map(r => <article className="panel" key={r.title}><p className="eyebrow">{r.topic} · {r.year}</p><h2>{r.title}</h2><p className="muted">{r.authors} · {r.venue}</p><p>{r.detail}</p><p><strong>Relevance to DataPact:</strong> {r.relevance}</p><a href={r.url} target="_blank" rel="noreferrer">Read original article ↗</a></article>)}</div>
    {!results.length && <p>No articles match these filters.</p>}
  </div>;
}

export function Help() {
  return <article className="reading public-wrap">
    <h1>Help centre</h1><p className="lead">Get started with DataPact.</p>
    <h2>For receivers</h2><ol><li>Open the <Link to="/receiver">Receiver dashboard</Link> and sign in with your receiver wallet in MetaMask. Choose Explore datasets.</li><li>Choose a registered dataset and submit a research purpose and access duration.</li><li>Open <Link to="/receiver/agreements">My agreements</Link> after approval, refresh blockchain state, review the exact terms and accept the agreement in your wallet.</li><li>Check effective permission and view the protected dataset in pages.</li></ol>
    <h2>For senders</h2><ol><li>Open the <Link to="/dashboard">Sender dashboard</Link> and sign in with your sender wallet.</li><li>Register the prepared datasets, open an application and complete its privacy assessment.</li><li>After approval, open Agreements, refresh blockchain state and create the agreement.</li><li>Withdraw institutional approval or revoke an on-chain agreement when future sharing should end.</li></ol>
    <h2>Troubleshooting</h2><details><summary>Authentication fails</summary><p>Check that MetaMask is installed and unlocked, the correct wallet is selected, and the backend is running. Wallet or network changes invalidate the session. Use Switch wallet / role, select the other account in MetaMask and sign in again. For simultaneous sessions, use separate browser profiles with their own wallets.</p></details><details><summary>Agreement not found or network error</summary><p>Use the configured chain and wallet. Refresh the agreement state. Do not retry a submitted transaction until its outcome is known.</p></details><details><summary>Access denied</summary><p>Access requires a valid approval, matching terms and dataset fingerprints, acceptance and an unexpired, unrevoked agreement. A failed verification denies access.</p></details>
    <Link to="/support">More support →</Link>
  </article>;
}

export function Support() {
  return <article className="reading public-wrap"><h1>Support</h1><p className="lead">Find help with your research data access.</p>
    <h2>Access and agreement questions</h2><p>Contact the institution administering your agreement through your existing research contact. Provide the agreement ID, the operation attempted and the error message, not your session token or private key.</p>
    <h2>Technical issues</h2><p>Review the troubleshooting guide and check the configured wallet and network. Never share your recovery phrase, private keys or authentication signatures.</p><Link to="/help" className="btn primary">Open help centre</Link>
  </article>;
}
