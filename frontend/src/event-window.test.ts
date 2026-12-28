import { describe, expect, it } from 'vitest';
import { approvalTime, approvalStart, eventWindow } from './event-window.js';

describe('bounded lifecycle lookup', () => {
  it('derives approval time from expiry and duration', () => {
    expect(approvalTime(1700000000 + 7 * 86400, 7)).toBe(1700000000);
    expect(() => approvalTime(100, 1)).toThrow();
    expect(() => approvalTime(1700000000, 0)).toThrow();
  });
  it('locates an old agreement with logarithmic reads rather than scanning recent windows', async () => {
    let calls = 0;
    const latest = { number: 10_000_000, timestamp: 120_000_000 };
    const start = await approvalStart(latest, 12_000_300, async (number) => {
      calls++;
      return { number, timestamp: number * 12 };
    });
    expect(start).toBe(1_000_000);
    expect(calls).toBeLessThan(25);
    expect(eventWindow(start, latest.number, 'forward')).toEqual({ start, end: start + 1999 });
  });
  it('handles the chain boundaries and irregular timestamps', async () => {
    const times = [1000, 1012, 1024, 1900, 1912];
    const latest = { number: 4, timestamp: times[4] };
    const read = async (number: number) => ({ number, timestamp: times[number] });
    expect(await approvalStart(latest, 1500, read)).toBe(3);
    expect(await approvalStart(latest, 0, read)).toBe(0);
    expect(await approvalStart(latest, 9999, read)).toBe(4);
  });
  it('rejects missing and malformed historical headers', async () => {
    const latest = { number: 10, timestamp: 1000 };
    await expect(approvalStart(latest, 800, async () => null)).rejects.toThrow();
    await expect(
      approvalStart(latest, 800, async (n) => ({ number: n + 1, timestamp: 500 }))
    ).rejects.toThrow();
  });
  it('bounds earlier and later windows and rejects invalid block numbers', () => {
    expect(eventWindow(999, 3000, 'backward')).toEqual({ start: 0, end: 999 });
    expect(eventWindow(2999, 3000, 'forward')).toEqual({ start: 2999, end: 3000 });
    expect(eventWindow(3000, 3000, 'backward')).toEqual({ start: 1001, end: 3000 });
    expect(() => eventWindow(3001, 3000, 'forward')).toThrow();
  });
});
