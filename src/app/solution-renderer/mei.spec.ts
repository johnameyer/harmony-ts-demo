import { CompleteChord } from 'harmony-ts';

import { noteId, toMei } from './mei';
import { solve } from '../solver/solve';

const solveIn = (key: string, minor: string | undefined, numerals: string[], soprano: string[] = []): CompleteChord[] => solve({ key, minor, numerals, soprano, bass: [], canModulate: false, useProgressions: false, spacing: '', search: 'default' });

const parse = (mei: string) => new DOMParser().parseFromString(mei, 'application/xml');

describe('toMei', () => {
  it('produces well-formed MEI with a note per voice per chord', () => {
    const result = solveIn('C', undefined, [ 'I', 'IV', 'V', 'I' ]);
    const doc = parse(toMei(result, 'p'));

    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelectorAll('note')).toHaveLength(16);
    const bass = [ ...doc.querySelectorAll('note') ].find(note => note.getAttribute('xml:id') === noteId('p', 3, 2));
    expect(bass?.getAttribute('pname')).toBe(result[2].voices[3].letterName.toLowerCase());
  });

  it.each([
    [ 'D', '2s' ],
    [ 'Bbm', '5f' ],
    [ 'C', '0' ],
    [ 'Am', '0' ],
  ])('uses the key signature of %s', (name, signature) => {
    const [ key, minor ] = name.split('m');
    const result = solveIn(key, minor, [ minor === undefined ? 'I' : 'i' ]);

    expect(parse(toMei(result, 'p')).querySelector('scoreDef')
      ?.getAttribute('key.sig')).toBe(signature);
  });

  it('shows accidentals outside the key and leaves the key signature implied', () => {
    // V in A minor raises G to G#
    const result = solveIn('A', '', [ 'i', 'V', 'i' ]);
    const notes = [ ...parse(toMei(result, 'p')).querySelectorAll('note') ];

    const gSharps = notes.filter(note => note.getAttribute('pname') === 'g');
    expect(gSharps.length).toBeGreaterThan(0);
    expect(gSharps.every(note => note.getAttribute('accid') === 's')).toBe(true);
  });

  it('labels each chord with its roman numeral', () => {
    const result = solveIn('D', undefined, [ 'I', 'ii65', 'V7/V', 'V' ]);

    expect([ ...parse(toMei(result, 'p')).querySelectorAll('harm') ].map(harm => harm.textContent)).toEqual([ 'I', 'ii65', 'V7/V', 'V' ]);
  });
});
