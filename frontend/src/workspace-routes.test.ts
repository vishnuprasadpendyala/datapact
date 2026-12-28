import { describe, expect, it } from 'vitest';
import {
  workspaceRoute,
  canEnterWorkspace,
  dashboardFor,
  senderPages,
  receiverPages,
} from './workspace-routes.js';

describe('PRF-03 workspace separation', () => {
  it('maps every sender page exclusively to the sender role', () => {
    for (const [path, title] of senderPages)
      expect(workspaceRoute(path)).toEqual({ role: 'sender', path, title });
  });
  it('maps receiver pages and existing receiver links to the receiver role', () => {
    for (const [path, title] of receiverPages)
      expect(workspaceRoute(path)).toEqual({ role: 'receiver', path, title });
    expect(workspaceRoute('/agreements')).toEqual(workspaceRoute('/receiver/agreements'));
    expect(workspaceRoute('/repository')).toEqual(workspaceRoute('/receiver/repository'));
  });
  it('does not classify public or unknown routes as protected workspaces', () => {
    for (const path of [
      '/',
      '/sign-in',
      '/help',
      '/research',
      '/dashboard/unknown',
      '/receiver/unknown',
    ])
      expect(workspaceRoute(path)).toBeNull();
  });
  it('requires the matching authenticated role for each workspace', () => {
    for (const role of ['sender', 'receiver'] as const) {
      expect(workspaceRoute(dashboardFor(role))?.role).toBe(role);
      expect(canEnterWorkspace(role, null)).toBe(false);
      expect(canEnterWorkspace(role, { role })).toBe(true);
      expect(canEnterWorkspace(role, { role: role === 'sender' ? 'receiver' : 'sender' })).toBe(
        false
      );
    }
  });
});
