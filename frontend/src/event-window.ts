/** Historical lookup hints are not permission or finality decisions. */
export const WINDOW_SIZE = 2000;
const APPROVAL_BUFFER = 300; // Search shortly before the recorded approval to allow ordinary clock skew.
type BlockTime = { number: number; timestamp: number };

/** Recover approval time from the bound expiry and the original access duration. */
export function approvalTime(expiry: number, days: number) {
  if (
    !Number.isSafeInteger(expiry) ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 30 ||
    expiry < days * 86400
  )
    throw Error('Invalid approval timing.');
  return expiry - days * 86400;
}

/** Find the first block at or after the search hint by timestamp, not average block time.
 * Requires available historical block headers; callers offer manual lookup if unavailable.
 */
export async function approvalStart(
  latest: BlockTime,
  approvedAt: number,
  read: (number: number) => Promise<BlockTime | null>
) {
  if (
    !Number.isSafeInteger(latest.number) ||
    latest.number < 0 ||
    !Number.isSafeInteger(latest.timestamp) ||
    latest.timestamp < 0 ||
    !Number.isSafeInteger(approvedAt) ||
    approvedAt < 0
  )
    throw Error('Invalid block reference.');
  const target = Math.max(0, approvedAt - APPROVAL_BUFFER);
  if (latest.timestamp < target) return latest.number;
  let low = 0,
    high = latest.number;
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    const block = await read(mid);
    if (
      !block ||
      block.number !== mid ||
      !Number.isSafeInteger(block.timestamp) ||
      block.timestamp < 0 ||
      block.timestamp > latest.timestamp
    )
      throw Error('Historical block unavailable.');
    if (block.timestamp < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function eventWindow(startOrEnd: number, latest: number, direction: 'forward' | 'backward') {
  if (![startOrEnd, latest].every(Number.isSafeInteger) || startOrEnd < 0 || latest < startOrEnd)
    throw Error('Enter a valid block number at or below the latest block.');
  return direction === 'forward'
    ? { start: startOrEnd, end: startOrEnd + Math.min(WINDOW_SIZE - 1, latest - startOrEnd) }
    : { start: Math.max(0, startOrEnd - WINDOW_SIZE + 1), end: startOrEnd };
}
