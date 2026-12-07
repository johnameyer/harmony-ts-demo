import { AbsoluteNote, Scale, Key, CompleteChord } from 'harmony-ts';


const MEI_NAMESPACE = 'http://www.music-encoding.org/ns/mei';

const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';

const MEI_ACCIDENTALS = { '-2': 'ff', '-1': 'f', 0: 'n', 1: 's', 2: 'x' };

export function noteId(prefix: string, voice: number, chord: number) {
  return `${prefix}-v${voice}c${chord}`;
}

function keySignature(scale: Scale) {
  // getNotesOfScale repeats the tonic at the octave
  const notes = Scale.getNotesOfScale(scale).slice(0, 7);
  const sharps = notes.filter(note => note.accidental > 0).length;
  const flats = notes.filter(note => note.accidental < 0).length;
  return sharps ? sharps + 's' : flats ? flats + 'f' : '0';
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

/**
 * Encodes a four-part solution as MEI, with soprano/alto on a treble staff, tenor/bass on a bass staff
 * and the roman numerals below. Notes are given ids from {@link noteId} so they can be found in the rendered SVG.
 */
export function toMei(result: CompleteChord[], prefix: string) {
  const doc = document.implementation.createDocument(MEI_NAMESPACE, null);

  // Creates an MEI element, leaving out undefined attributes
  const el = (name: string, attributes: Record<string, string | number | undefined> = {}, ...children: (Node | string)[]) => {
    const element = doc.createElementNS(MEI_NAMESPACE, name);
    for(const [ attribute, value ] of Object.entries(attributes)) {
      if(value !== undefined) {
        element.setAttributeNS(attribute.startsWith('xml:') ? XML_NAMESPACE : null, attribute, String(value));
      }
    }
    element.append(...children);
    return element;
  };

  const scale = result[0].romanNumeral.scale;
  const accidentalsInScale = Scale.getNotesOfScale(scale).reduce((agg, item) => ({ ...agg, [item.letterName]: item.accidental }), {});
  const runningAccidentals = { 1: {}, 2: {}};

  const note = (abs: AbsoluteNote, staff: number, voice: number, chord: number, stem: string) => {
    const previousWasAltered = runningAccidentals[staff][abs.letterName + abs.octavePosition];
    const currentIsAltered = accidentalsInScale[abs.letterName] != abs.accidental;
    const shown = previousWasAltered || currentIsAltered;
    if(shown) {
      runningAccidentals[staff][abs.letterName + abs.octavePosition] = currentIsAltered;
    }
    return el('note', {
      'xml:id': noteId(prefix, voice, chord),
      pname: abs.letterName.toLowerCase(),
      oct: abs.octavePosition,
      dur: 4,
      'stem.dir': stem,
      // accid is drawn, accid.ges is implied by the key signature
      accid: shown ? MEI_ACCIDENTALS[abs.accidental] : undefined,
      'accid.ges': !shown && abs.accidental ? MEI_ACCIDENTALS[abs.accidental] : undefined,
    });
  };

  // One measure per chord, with invisible barlines, so Verovio can wrap the score onto multiple systems
  const measure = (chord: CompleteChord, i: number) => el('measure', { n: i + 1, right: i === result.length - 1 ? 'end' : 'invis' },
    el('staff', { n: 1 },
      el('layer', { n: 1 }, note(chord.voices[0], 1, 0, i, 'up')),
      el('layer', { n: 2 }, note(chord.voices[1], 1, 1, i, 'down')),
    ),
    el('staff', { n: 2 },
      el('layer', { n: 1 }, note(chord.voices[2], 2, 2, i, 'up')),
      el('layer', { n: 2 }, note(chord.voices[3], 2, 3, i, 'down')),
    ),
    el('harm', { tstamp: 1, staff: 2, place: 'below' }, label(chord)),
  );

  const mei = el('mei', { meiversion: '5.0' },
    el('meiHead', {}, el('fileDesc', {}, el('titleStmt', {}, el('title')), el('pubStmt'))),
    el('music', {}, el('body', {}, el('mdiv', {}, el('score', {},
      // measures are only there to allow line breaks, so their numbers mean nothing to the reader
      el('scoreDef', { 'key.sig': keySignature(scale), 'mnum.visible': 'false' },
        el('staffGrp', { symbol: 'brace', 'bar.thru': 'true' },
          el('staffDef', { n: 1, lines: 5, 'clef.shape': 'G', 'clef.line': 2 }),
          el('staffDef', { n: 2, lines: 5, 'clef.shape': 'F', 'clef.line': 4 }),
        ),
      ),
      el('section', {}, ...result.map(measure)),
    )))),
  );

  doc.append(mei);
  return new XMLSerializer().serializeToString(doc);
}
