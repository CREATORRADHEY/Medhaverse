import { bad } from './errors.js';

export type QuantityUnit = 'kg' | 'tonnes';

export function roundKg(value: number): number {
  return Math.round(value * 100) / 100;
}

export function normaliseQuantityKg(quantity: number, unit: QuantityUnit = 'kg'): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw bad(400, 'Quantity must be a positive number.');
  }
  const factor = unit === 'tonnes' ? 1000 : 1;
  const normalised = roundKg(quantity * factor);
  if (normalised <= 0 || normalised > 10_000_000) {
    throw bad(400, 'Normalised quantity must be between 0.01 kg and 10,000,000 kg.');
  }
  return normalised;
}
