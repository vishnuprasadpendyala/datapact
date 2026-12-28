import { MAX_DATASET_BYTES } from './bounded-file.js';
import { parseSyntheticCsv } from './synthetic-csv.js';

export const PUBLIC_VERSION = 'public-1';
export const publicTerms =
  'Read-only access through DataPact; future platform access may be withdrawn. Public source data remains available under its original licence; cite the World Bank and data providers.';
export const publicDatasets = {
  climate: {
    title: 'CO2 emissions per capita',
    description:
      'Annual national CO2 emissions excluding land use, land-use change and forestry (tonnes CO2e per capita).',
    indicator: 'EN.GHG.CO2.PC.CE.AR5',
    column: 'co2e_tonnes_per_capita',
    provider: 'European Commission Joint Research Centre (EDGAR); International Energy Agency',
  },
  energy: {
    title: 'Access to electricity',
    description: 'Annual share of the population with access to electricity (%).',
    indicator: 'EG.ELC.ACCS.ZS',
    column: 'electricity_access_percent',
    provider: 'World Bank, SDG 7.1.1 Electrification Dataset',
  },
  mobility: {
    title: 'Air transport passengers',
    description:
      'Annual passengers carried by registered air carriers, as reported in World Development Indicators.',
    indicator: 'IS.AIR.PSGR',
    column: 'passengers_carried',
    provider: 'International Civil Aviation Organization (ICAO)',
  },
} as const;
export type DatasetId = keyof typeof publicDatasets;
export type DatasetMode = 'synthetic' | 'public';
export const countries = [
  'SWE',
  'NOR',
  'DNK',
  'FIN',
  'DEU',
  'FRA',
  'GBR',
  'IND',
  'USA',
  'CAN',
] as const;
export function readDatasetMode(value: string | undefined): DatasetMode {
  if (value === undefined || value === 'synthetic') return 'synthetic';
  if (value === 'public') return value;
  throw Error('DATASET_MODE must be synthetic or public');
}
export function publicMetadata(id: DatasetId) {
  const d = publicDatasets[id];
  return {
    description: d.description,
    source: `World Bank: World Development Indicators: ${d.provider}`,
    sourceUrl: `https://data.worldbank.org/indicator/${d.indicator}`,
    license: 'CC BY 4.0 (World Bank additional terms)',
    licenseUrl: 'https://data.worldbank.org/summary-terms-of-use',
    coverage: 'Selected countries, 2010–2023; missing observations omitted.',
  };
}

/** Validate the normalized, deliberately narrow schema of public aggregate observations.
 * This is not a general CSV importer or proof of provenance. All input is institutional.
 */
export function parseDatasetCsv(
  bytes: Buffer,
  id: DatasetId,
  version: string
): { columns: string[]; rows: string[][] } {
  if (version === '1') return { columns: ['sample', 'value'], rows: parseSyntheticCsv(bytes) };
  if (version !== PUBLIC_VERSION || bytes.length > MAX_DATASET_BYTES)
    throw Error('Invalid public dataset version or size');
  const columns = ['country_code', 'year', publicDatasets[id].column];
  const lines = bytes.toString('utf8').trimEnd().split(/\r?\n/);
  if (lines.shift() !== columns.join(',') || !lines.length)
    throw Error('Invalid public dataset schema');
  const seen = new Set<string>();
  const rows = lines.map((line) => {
    const m = /^([A-Z]{3}),(20[0-9]{2}),(\d{1,12}(?:\.\d{1,15})?)$/.exec(line);
    if (!m || !(countries as readonly string[]).includes(m[1]))
      throw Error('Invalid public observation');
    const year = Number(m[2]),
      value = Number(m[3]),
      key = `${m[1]},${m[2]}`;
    if (
      year < 2010 ||
      year > 2023 ||
      seen.has(key) ||
      !Number.isFinite(value) ||
      (id === 'energy' && value > 100)
    )
      throw Error('Invalid or duplicate observation');
    seen.add(key);
    return [m[1], m[2], m[3]];
  });
  return { columns, rows };
}
