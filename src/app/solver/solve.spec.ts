import { solve } from './solve';
import { solveParams } from './testing';

describe('solve', () => {
  it('voices each requested numeral in four parts', () => {
    const result = solve(solveParams({ key: 'D', numerals: [ 'I', 'IV', 'V7', 'I' ] }));

    expect(result.map(chord => chord.romanNumeral.name)).toEqual([ 'I', 'IV', 'V7', 'I' ]);
    for(const chord of result) {
      const [ soprano, alto, tenor, bass ] = chord.voices.map(voice => voice.midi);
      expect(soprano).toBeGreaterThanOrEqual(alto);
      expect(alto).toBeGreaterThanOrEqual(tenor);
      expect(tenor).toBeGreaterThanOrEqual(bass);
    }
  });

  it('solves in a minor key', () => {
    const result = solve(solveParams({ key: 'D', minor: '', numerals: [ 'i', 'V', 'i' ] }));

    expect(result.map(chord => chord.romanNumeral.name)).toEqual([ 'i', 'V', 'i' ]);
    // V in D minor has the raised leading tone
    expect(result[1].voices.map(voice => voice.name)).toEqual(expect.arrayContaining([ expect.stringMatching(/^C#/) ]));
  });

  it('respects a given soprano line', () => {
    const result = solve(solveParams({ key: 'C', numerals: [ 'I', 'V', 'I' ], soprano: [ 'E5', 'D5', 'C5' ] }));

    expect(result.map(chord => chord.voices[0].name)).toEqual([ 'E5', 'D5', 'C5' ]);
  });
});
