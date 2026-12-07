import { Params } from './solve';

/** Solver parameters for tests: C major with nothing constrained, unless overridden. */
export function solveParams(overrides: Partial<Params> = {}): Params {
  return {
    key: 'C',
    minor: undefined,
    numerals: [],
    soprano: [],
    bass: [],
    canModulate: false,
    useProgressions: false,
    spacing: '',
    search: 'default',
    ...overrides,
  };
}
