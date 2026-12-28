import { performance } from 'node:perf_hooks';
import { createHash } from 'node:crypto';

/** Measure complete HTTP request/response time for protected synthetic pages. */
const [dataset, agreement, offsetText = '0', countText = '20'] = process.argv.slice(2);
const offset = Number(offsetText),
  count = Number(countText);
const token = process.env.DATAPACT_EVAL_TOKEN;
const validInteger = (text, value, max) =>
  /^(0|[1-9][0-9]*)$/.test(text) && Number.isSafeInteger(value) && value >= 0 && value <= max;
if (
  !['energy', 'climate', 'mobility'].includes(dataset) ||
  !/^0x[0-9a-f]{64}$/.test(agreement ?? '') ||
  !/^[0-9a-f]{64}$/.test(token ?? '') ||
  !validInteger(offsetText, offset, 65536) ||
  !validInteger(countText, count, 100) ||
  count < 1
) {
  console.error(
    'Usage: node scripts/measure-access.mjs DATASET AGREEMENT_ID [OFFSET] [SAMPLES]; set a short-lived receiver token privately.'
  );
  process.exitCode = 1;
} else {
  const url = `http://127.0.0.1:3001/api/datasets/${dataset}/agreements/${agreement}/rows?offset=${offset}`;
  const samples = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    try {
      const response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      const raw = await response.arrayBuffer();
      const durationMs = performance.now() - start;
      const noStore = response.headers.get('cache-control') === 'no-store';
      let rowCount = null,
        correctPage = false,
        pageFingerprint = null;
      if (response.ok) {
        const page = JSON.parse(new TextDecoder().decode(raw));
        if (
          page.dataset === dataset &&
          page.offset === offset &&
          Array.isArray(page.rows) &&
          page.rows.length <= 20 &&
          noStore
        ) {
          correctPage = true;
          rowCount = page.rows.length;
          pageFingerprint =
            '0x' + createHash('sha256').update(JSON.stringify(page.rows)).digest('hex');
        }
      }
      samples.push({
        sample: i + 1,
        status: response.status,
        durationMs: Number(durationMs.toFixed(3)),
        noStore,
        rowCount,
        correctPage,
        pageFingerprint,
      });
    } catch {
      samples.push({
        sample: i + 1,
        status: null,
        durationMs: Number((performance.now() - start).toFixed(3)),
        error: 'request failed or invalid response',
      });
    }
    if (samples.at(-1).status === 401) break; // Expired session: do not continue hammering the endpoint.
  }
  const successful = samples
    .filter((s) => s.status === 200 && s.correctPage)
    .map((s) => s.durationMs)
    .sort((a, b) => a - b);
  const percentile = (p) =>
    successful.length ? successful[Math.max(0, Math.ceil(successful.length * p) - 1)] : null;
  console.log(
    JSON.stringify(
      {
        observedAt: new Date().toISOString(),
        dataset,
        agreement,
        offset,
        requestedSamples: count,
        recordedSamples: samples.length,
        successCount: successful.length,
        otherCount: samples.length - successful.length,
        latencyMs: {
          min: successful[0] ?? null,
          median: percentile(0.5),
          p95: percentile(0.95),
          max: successful.at(-1) ?? null,
        },
        method:
          'Sequential localhost HTTP timing, including complete body read and any RPC work; nearest-rank percentiles; no warmup excluded.',
        note: 'Only synthetic page fingerprints and counts retained. Successful requests also create release audit records. No actual rows or credentials printed.',
        samples,
      },
      null,
      2
    )
  );
  if (successful.length !== count) process.exitCode = 1;
}
