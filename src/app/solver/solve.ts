import { Scale, Key, IncompleteChord, RomanNumeral, AbsoluteNote, Harmonizer, PartWritingParameters, defaultPartWritingParameters, PartWriterParameters, PartWriter, flattenResult, CompleteChord, Note } from 'harmony-ts';

export interface Params {
  key: string;
  minor: string;
  numerals: string[];
  soprano: string[];
  bass: string[];
  endCadence?: string;
  canModulate: boolean;
  useProgressions: boolean;
  spacing: string;
  search: string;
}

/** Parses a note, with or without an octave. Throws if it isn't one. */
export function noteFromString(note: string) {
  if(note.match('[0-9]')) {
    return AbsoluteNote.fromString(note);
  }
  return Note.fromString(note);
}

export function solve({ key, minor, numerals, soprano, bass, canModulate, useProgressions, spacing, endCadence, search }: Params) {
  const scale = [ Key.fromString(key), minor === undefined ? Scale.Quality.MAJOR : Scale.Quality.MINOR ] as Scale;
  const constraints = new Array(Math.max(numerals.length, soprano.length, bass.length)).fill(0)
    .map((_, i) => new IncompleteChord({ romanNumeral: numerals[i] ? RomanNumeral.fromString(numerals[i], scale) : undefined, voices: [ soprano[i] ? noteFromString(soprano[i]) : undefined, undefined, undefined, bass[i] ? noteFromString(bass[i]) : undefined ] }));
  if(spacing) {
    constraints[0] = new IncompleteChord({ romanNumeral: RomanNumeral.fromString(numerals[0], scale), voices: spacing.split(' ').map(note => noteFromString(note)) });
  }
  if(endCadence) {
    constraints[constraints.length - 1].flags[endCadence] = true;
  }
  
  const harmonizer = new Harmonizer({ canModulate, useProgressions });
  const params: PartWritingParameters = defaultPartWritingParameters;
  const yieldOrdering = {
    default: PartWriterParameters.defaultOrdering,
    depth: PartWriterParameters.depthOrdering,
    greedy: PartWriterParameters.greedyOrdering,
  }[search];
  const iterator = new PartWriter({ yieldOrdering }, params, harmonizer).voiceAll(constraints, scale);
  
  const result = flattenResult(iterator).next().value as CompleteChord[];
  return result;
}

/** A solution as plain data, which can be posted to and from a web worker. */
export interface SerializedChord {
  voices: string[];
  romanNumeral: string;
  scale: Scale;
  flags: CompleteChord['flags'];
}

export function serializeSolution(solution: CompleteChord[]): SerializedChord[] {
  return solution.map(chord => ({
    voices: chord.voices.map(voice => voice.name),
    romanNumeral: chord.romanNumeral.name,
    scale: chord.romanNumeral.scale,
    flags: chord.flags,
  }));
}

export function deserializeSolution(solution: SerializedChord[]): CompleteChord[] {
  return solution.map(chord => new CompleteChord(chord.voices.map(AbsoluteNote.fromString), RomanNumeral.fromString(chord.romanNumeral, chord.scale), chord.flags));
}
