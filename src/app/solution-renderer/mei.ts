import { AbsoluteNote, Scale, Key, CompleteChord } from 'harmony-ts';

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
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

/**
 * Encodes a four-part solution as MEI, with soprano/alto on a treble staff, tenor/bass on a bass staff
 * and the roman numerals below. Notes are given ids from {@link noteId} so they can be found in the rendered SVG.
 */
export function toMei(result: CompleteChord[], prefix: string) {
  const scale = result[0].romanNumeral.scale;
  const accidentalsInScale = Scale.getNotesOfScale(scale).reduce((agg, item) => ({ ...agg, [item.letterName]: item.accidental }), {});
  const runningAccidentals = { 1: {}, 2: {}};

  const note = (abs: AbsoluteNote, staff: number, voice: number, chord: number, stem: string) => {
    const previousWasAltered = runningAccidentals[staff][abs.letterName + abs.octavePosition];
    const currentIsAltered = accidentalsInScale[abs.letterName] != abs.accidental;
    let accidental = '';
    if(previousWasAltered || currentIsAltered) {
      accidental = ` accid="${MEI_ACCIDENTALS[abs.accidental]}"`;
      runningAccidentals[staff][abs.letterName + abs.octavePosition] = currentIsAltered;
    } else if(abs.accidental) {
      accidental = ` accid.ges="${MEI_ACCIDENTALS[abs.accidental]}"`;
    }
    return `<note xml:id="${noteId(prefix, voice, chord)}" pname="${abs.letterName.toLowerCase()}" oct="${abs.octavePosition}" dur="4" stem.dir="${stem}"${accidental}/>`;
  };

  const layer = (staff: number, voice: number, stem: string, n: number) => `<layer n="${n}">${result.map((chord, i) => note(chord.voices[voice], staff, voice, i, stem)).join('')}</layer>`;

  const harms = result.map((chord, i) => `<harm tstamp="${i + 1}" staff="2" place="below">${label(chord)}</harm>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.0">
<meiHead><fileDesc><titleStmt><title/></titleStmt><pubStmt/></fileDesc></meiHead>
<music><body><mdiv><score>
<scoreDef key.sig="${keySignature(scale)}"><staffGrp symbol="brace" bar.thru="true">
<staffDef n="1" lines="5" clef.shape="G" clef.line="2"/>
<staffDef n="2" lines="5" clef.shape="F" clef.line="4"/>
</staffGrp></scoreDef>
<section><measure n="1" metcon="false" right="end">
<staff n="1">${layer(1, 0, 'up', 1)}${layer(1, 1, 'down', 2)}</staff>
<staff n="2">${layer(2, 2, 'up', 1)}${layer(2, 3, 'down', 2)}</staff>
${harms}
</measure></section>
</score></mdiv></body></music></mei>`;
}
