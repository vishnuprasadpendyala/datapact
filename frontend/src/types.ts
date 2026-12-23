export type Session = {
  token: string;
  expiry: number;
  wallet: string;
  role: 'sender' | 'receiver';
};
export type Dataset = {
  id: string;
  title: string;
  version: string;
  digest: string;
  description?: string;
  source?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
  coverage?: string;
};
export type Application = {
  id: string;
  dataset: string;
  receiver: string;
  purpose: string;
  duration: number;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  assessment?: string | null;
  terms: string | null;
  binding: string | null;
};
export type Api = <T>(path: string, body?: unknown) => Promise<T>;
export type Run = (work: () => Promise<void>) => () => Promise<void>;
