import type { CalcContext, Project, Proxy, QolDomain, Range } from '@deadweight/engine';
import cpiFile from '../../../data/cpi-canada.json';
import ratesFile from '../../../data/discount-rates.json';
import proxiesFile from '../../../data/proxies.json';
import qolFile from '../../../data/quality-of-life.json';
import exampleFile from '../../../data/examples/supportive-housing.json';

export const cpi = cpiFile;
export const ctx: CalcContext = { cpi: cpiFile.values };

/** Years with a CPI value, newest first. */
export const cpiYears: number[] = Object.keys(cpiFile.values)
  .map(Number)
  .sort((a, b) => b - a);
export const latestCpiYear = cpiYears[0] ?? new Date().getFullYear();

export const rates = ratesFile;
export const defaultDiscountRate: Range = ratesFile.default;
export const referenceRate = ratesFile.rates.find((r) => r.id === ratesFile.reference)?.rate ?? 0.07;

export interface LibraryProxy extends Proxy {
  id: string;
  period?: string;
}
export const proxyLibrary: LibraryProxy[] = proxiesFile.proxies.map(({ statcan: _statcan, ...p }) => p as LibraryProxy);

export const qolDomains = qolFile.domains as { id: QolDomain; label: string }[];
export const qolMeta = qolFile.meta;

export const exampleProject = (): Project => structuredClone(exampleFile) as Project;
