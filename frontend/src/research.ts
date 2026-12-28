/** Curated literature, not a live publication index or an endorsement. */
export type Publication = {
  topic: string;
  year: number;
  title: string;
  authors: string;
  venue: string;
  kind: 'Conference paper' | 'Journal article' | 'Preprint';
  detail: string;
  relevance: string;
  url: string;
};

export const publications: readonly Publication[] = [
  {
    topic: 'Blockchain',
    year: 2018,
    title: 'Do You Need a Blockchain?',
    authors: 'Karl Wüst and Arthur Gervais',
    venue: 'Crypto Valley Conference on Blockchain Technology',
    kind: 'Conference paper',
    detail:
      'Compares database and blockchain designs and offers a decision method for selecting an appropriate system.',
    relevance:
      'Helps evaluate whether independently inspectable records justify the costs and trust assumptions of a public blockchain.',
    url: 'https://doi.org/10.1109/CVCBT.2018.00011',
  },
  {
    topic: 'Smart contracts',
    year: 2018,
    title: 'Enforceable Data Sharing Agreements Using Smart Contracts',
    authors: 'Kevin Liu, Harsh Desai, Lalana Kagal and Murat Kantarcioglu',
    venue: 'arXiv:1804.10645',
    kind: 'Preprint',
    detail:
      'Investigates using smart contracts to represent and enforce conditions in data-sharing agreements.',
    relevance:
      'Provides a comparison for agreement commitments. DataPact does not implement the paper’s monetary penalties or external voting.',
    url: 'https://arxiv.org/abs/1804.10645',
  },
  {
    topic: 'Data governance',
    year: 2016,
    title: 'The FAIR Guiding Principles for scientific data management and stewardship',
    authors: 'Mark D. Wilkinson et al.',
    venue: 'Scientific Data',
    kind: 'Journal article',
    detail:
      'Sets out principles for discovering, accessing, combining and reusing scholarly data with appropriate metadata.',
    relevance:
      'Informs dataset descriptions and provenance. FAIR accessibility is compatible with appropriate access restrictions.',
    url: 'https://doi.org/10.1038/sdata.2016.18',
  },
  {
    topic: 'Auditability',
    year: 2015,
    title: 'CONIKS: Bringing Key Transparency to End Users',
    authors:
      'Marcela S. Melara, Aaron Blankstein, Joseph Bonneau, Edward W. Felten and Michael J. Freedman',
    venue: '24th USENIX Security Symposium',
    kind: 'Conference paper',
    detail:
      'Describes a transparency service that lets users check the consistency of public-key directory records.',
    relevance:
      'Illustrates a non-blockchain approach to independently checking records. DataPact does not implement CONIKS.',
    url: 'https://www.usenix.org/conference/usenixsecurity15/technical-sessions/presentation/melara',
  },
  {
    topic: 'Blockchain',
    year: 2015,
    title: 'Enigma: Decentralized Computation Platform with Guaranteed Privacy',
    authors: 'Guy Zyskind, Oz Nathan and Alex Pentland',
    venue: 'arXiv:1506.03471',
    kind: 'Preprint',
    detail:
      'Proposes combining distributed private computation and storage with a blockchain coordination layer.',
    relevance:
      'Contrasts with DataPact’s institutional repository. DataPact does not implement secure multi-party computation or claim those privacy guarantees.',
    url: 'https://arxiv.org/abs/1506.03471',
  },
];

export const publicationTopics = [...new Set(publications.map((p) => p.topic))].sort();
export type PublicationOrder = 'relevance' | 'newest' | 'oldest';

function normalise(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function searchPublications(
  query: string,
  topic: string,
  order: PublicationOrder
): Publication[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  const matches = publications.filter((p) => {
    const haystack = normalise(
      [p.title, p.authors, p.topic, p.venue, p.kind, p.year, p.detail, p.relevance].join(' ')
    );
    return (
      (topic === 'All topics' || p.topic === topic) &&
      words.every((word) => haystack.includes(word))
    );
  });
  return order === 'relevance'
    ? matches
    : matches.sort((a, b) => (order === 'newest' ? b.year - a.year : a.year - b.year));
}
