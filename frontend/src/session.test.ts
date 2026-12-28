import { describe, expect, test } from 'vitest';
import { createSessionGate } from './session.js';
import type { Session } from './types.js';
const session: Session = {
  token: 'test-token',
  wallet: 'test-wallet',
  expiry: 2,
  role: 'receiver',
};

describe('PBI-06 frontend session isolation', () => {
  test('rejects an old response after wallet change or logout', () => {
    const gate = createSessionGate(() => 1000);
    const old = gate.epoch();
    expect(gate.install(old, session)).toBe(true);
    expect(gate.valid(old, session.token)).toBe(true);
    gate.clear();
    expect(gate.valid(old, session.token)).toBe(false);
    expect(gate.install(old, session)).toBe(false);
    expect(gate.install(gate.epoch(), { ...session, token: 'new-token' })).toBe(true);
    expect(gate.valid(gate.epoch(), session.token)).toBe(false);
  });
  test('expires at the exact boundary', () => {
    let now = 1999;
    const gate = createSessionGate(() => now);
    expect(gate.install(gate.epoch(), session)).toBe(true);
    now = 2000;
    expect(gate.valid(gate.epoch(), session.token)).toBe(false);
  });
  test('rejects expired or malformed login responses and duplicate installation', () => {
    const gate = createSessionGate(() => 1000);
    expect(gate.install(0, { ...session, expiry: 1 })).toBe(false);
    expect(gate.install(0, { ...session, token: '' })).toBe(false);
    expect(gate.install(0, session)).toBe(true);
    expect(gate.install(0, session)).toBe(false);
  });
});
