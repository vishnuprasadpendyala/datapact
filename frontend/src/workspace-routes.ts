import type { Session } from './types.js';

export const senderPages = [
  ['/dashboard', 'Overview'],
  ['/dashboard/repository', 'Research repository'],
  ['/dashboard/applications', 'Access applications'],
  ['/dashboard/reviews', 'Privacy reviews'],
  ['/dashboard/agreements', 'Agreements'],
  ['/dashboard/contract', 'Blockchain registry'],
  ['/dashboard/access-records', 'Access records'],
] as const;

export const receiverPages = [
  ['/receiver', 'Overview'],
  ['/receiver/repository', 'Explore datasets'],
  ['/receiver/applications', 'My applications'],
  ['/receiver/agreements', 'My agreements'],
  ['/receiver/access-history', 'Access history'],
] as const;

export function workspaceRoute(path: string) {
  // Retain links from the earlier interface.
  const canonical =
    path === '/agreements'
      ? '/receiver/agreements'
      : path === '/repository'
        ? '/receiver/repository'
        : path;
  const sender = senderPages.find(([url]) => url === canonical);
  const receiver = receiverPages.find(([url]) => url === canonical);
  if (sender) return { role: 'sender' as const, path: canonical, title: sender[1] };
  if (receiver) return { role: 'receiver' as const, path: canonical, title: receiver[1] };
  return null;
}

export function canEnterWorkspace(role: Session['role'], session: Pick<Session, 'role'> | null) {
  return session?.role === role;
}

export const dashboardFor = (role: Session['role']) =>
  role === 'sender' ? '/dashboard' : '/receiver';
export const roleName = (role: Session['role']) => (role === 'sender' ? 'Sender' : 'Receiver');
