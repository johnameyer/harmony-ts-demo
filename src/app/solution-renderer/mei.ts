import { AbsoluteNote, Scale, Key, CompleteChord, Note } from 'harmony-ts';

const MEI_NAMESPACE = 'http://www.music-encoding.org/ns/mei';

const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';

const MEI_ACCIDENTALS = { '-2': 'ff', '-1': 'f', 0: 'n', 1: 's', 2: 'x' };

/** Soprano and alto share the treble staff, tenor and bass the bass staff; each staff's upper voice is stemmed up. */
const STAVES = [
  { clef: { shape: 'G', line: 2 }, voices: [ 0, 1 ] },
  { clef: { shape: 'F', line: 4 }, voices: [ 2, 3 ] },
];

const STEMS = [ 'up', 'down' ];

const VOICES = STAVES.flatMap(staff => staff.voices);

function noteId(prefix: string, voice: number, chord: number) {
  return `${prefix}-v${voice}c${chord}`;
}

/** The ids of a chord's notes in the rendered score, as given by {@link toMei}. */
export function chordNoteIds(prefix: string, chord: number) {
  return VOICES.map(voice => noteId(prefix, voice, chord));
}

function keySignature(scaleNotes: Note[]) {
  // getNotesOfScale repeats the tonic at the octave
  const notes = scaleNotes.slice(0, 7);
  const sharps = notes.filter(note => note.accidental > 0).length;
  const flats = notes.filter(note => note.accidental < 0).length;
  return sharps ? sharps + 's' : flats ? flats + 'f' : '0';
}

/**
 * Decides how each note's accidental is written, called for notes in the order they're played: shown when it
 * differs from the key or follows an alteration on the same staff line, otherwise implied by the key signature.
 */
function accidentalSpeller(scaleNotes: Note[]) {
  const inKey: Record<string, number> = Object.fromEntries(scaleNotes.map(note => [ note.letterName, note.accidental ]));
  const alteredLines: Record<string, boolean> = {};
  return (note: AbsoluteNote, staff: number) => {
    const line = `${staff}:${note.letterName}${note.octavePosition}`;
    const altered = inKey[note.letterName] !== note.accidental;
    const shown = alteredLines[line] || altered;
    if(shown) {
      alteredLines[line] = altered;
    }
    return {
      // accid is drawn, accid.ges is implied by the key signature
      accid: shown ? MEI_ACCIDENTALS[note.accidental] : undefined,
      'accid.ges': !shown && note.accidental ? MEI_ACCIDENTALS[note.accidental] : undefined,
    };
  };
}

function label(chord: CompleteChord) {
  // Rendered with the Campania font, which stacks inversion figures and draws o / 0 as diminished / half-diminished
  let text = chord.romanNumeral.name;
  if(chord.flags?.sequence) {
    text = '(' + text + ')';
  }
  if(chord.flags?.pivot) {
    const scale = chord.romanNumeral.scale;
    text += ' (in ' + Key.toString(scale[0]) + (scale[1] === Scale.Quality.MAJOR ? '' : 'm') + ')';
  }
  return text;
}

/** Creates MEI elements in `doc`, leaving out undefined attributes. */
function elementFactory(doc: XMLDocument) {
  return (name: string, attributes: Record<string, string | number | undefined> = {}, ...children: (Node | string)[]) => {
    const element = doc.createElementNS(MEI_NAMESPACE, name);
    for(const [ attribute, value ] of Object.entries(attributes)) {
      if(value !== undefined) {
        element.setAttributeNS(attribute.startsWith('xml:') ? XML_NAMESPACE : null, attribute, String(value));
      }
    }
    element.append(...children);
    return element;
  };
}

/**
 * Encodes a four-part solution as MEI, laid out as in {@link STAVES} with the roman numerals below.
 * Notes are given the ids from {@link chordNoteIds} so they can be found in the rendered SVG.
 */
export function toMei(result: CompleteChord[], prefix: string) {
  const doc = document.implementation.createDocument(MEI_NAMESPACE, null) as XMLDocument;
  const el = elementFactory(doc);
  const scaleNotes = Scale.getNotesOfScale(result[0].romanNumeral.scale);
  const spell = accidentalSpeller(scaleNotes);

  const note = (chord: CompleteChord, index: number, voice: number, staff: number, layer: number) => el('note', {
    'xml:id': noteId(prefix, voice, index),
    pname: chord.voices[voice].letterName.toLowerCase(),
    oct: chord.voices[voice].octavePosition,
    dur: 4,
    'stem.dir': STEMS[layer],
    ...spell(chord.voices[voice], staff),
  });

  // One measure per chord, with invisible barlines, so Verovio can wrap the score onto multiple systems
  const measure = (chord: CompleteChord, index: number) => el('measure', { n: index + 1, right: index === result.length - 1 ? 'end' : 'invis' },
    ...STAVES.map(({ voices }, staff) => el('staff', { n: staff + 1 },
      ...voices.map((voice, layer) => el('layer', { n: layer + 1 }, note(chord, index, voice, staff, layer))),
    )),
    el('harm', { tstamp: 1, staff: STAVES.length, place: 'below' }, label(chord)),
  );

  doc.append(el('mei', { meiversion: '5.0' },
    el('meiHead', {}, el('fileDesc', {}, el('titleStmt', {}, el('title')), el('pubStmt'))),
    el('music', {}, el('body', {}, el('mdiv', {}, el('score', {},
      // measures are only there to allow line breaks, so their numbers mean nothing to the reader
      el('scoreDef', { 'key.sig': keySignature(scaleNotes), 'mnum.visible': 'false' },
        el('staffGrp', { symbol: 'brace', 'bar.thru': 'true' },
          ...STAVES.map(({ clef }, staff) => el('staffDef', { n: staff + 1, lines: 5, 'clef.shape': clef.shape, 'clef.line': clef.line })),
        ),
      ),
      el('section', {}, ...result.map(measure)),
    )))),
  ));
  return new XMLSerializer().serializeToString(doc);
}
