import { Injectable } from '@angular/core';
import { AbsoluteNote } from 'harmony-ts';

/** Plays notes on a sampled piano, loading Tone.js and the samples on first use. */
@Injectable({
  providedIn: 'root',
})
export class PlayerService {

  private piano: import('tone').Sampler | undefined;

  private loading: Promise<void> | undefined;

  /** Loads the piano if it isn't already, resolving once it's ready to play. */
  load() {
    this.loading ??= this.createPiano().then(piano => {
      this.piano = piano;
    }, error => {
      // allow a later play to retry, e.g. after a failed download
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  /** Starts the given notes, which ring until released. Does nothing until the piano has loaded. */
  play(notes: AbsoluteNote[]) {
    for(const note of notes) {
      if(note) {
        this.piano?.triggerAttack(note.name.replace('##', 'X'));
      }
    }
  }

  releaseAll() {
    this.piano?.releaseAll();
  }

  private async createPiano() {
    const Tone = await import('tone');
    const piano = new Tone.Sampler({
      urls: {
        A0: 'A0.[mp3|ogg]',
        C1: 'C1.[mp3|ogg]',
        'D#1': 'Ds1.[mp3|ogg]',
        'F#1': 'Fs1.[mp3|ogg]',
        A1: 'A1.[mp3|ogg]',
        C2: 'C2.[mp3|ogg]',
        'D#2': 'Ds2.[mp3|ogg]',
        'F#2': 'Fs2.[mp3|ogg]',
        A2: 'A2.[mp3|ogg]',
        C3: 'C3.[mp3|ogg]',
        'D#3': 'Ds3.[mp3|ogg]',
        'F#3': 'Fs3.[mp3|ogg]',
        A3: 'A3.[mp3|ogg]',
        C4: 'C4.[mp3|ogg]',
        'D#4': 'Ds4.[mp3|ogg]',
        'F#4': 'Fs4.[mp3|ogg]',
        A4: 'A4.[mp3|ogg]',
        C5: 'C5.[mp3|ogg]',
        'D#5': 'Ds5.[mp3|ogg]',
        'F#5': 'Fs5.[mp3|ogg]',
        A5: 'A5.[mp3|ogg]',
        C6: 'C6.[mp3|ogg]',
        'D#6': 'Ds6.[mp3|ogg]',
        'F#6': 'Fs6.[mp3|ogg]',
        A6: 'A6.[mp3|ogg]',
        C7: 'C7.[mp3|ogg]',
        'D#7': 'Ds7.[mp3|ogg]',
        'F#7': 'Fs7.[mp3|ogg]',
        A7: 'A7.[mp3|ogg]',
        C8: 'C8.[mp3|ogg]',
      },
      release: 1,
      baseUrl: './assets/salamander/',
    }).toDestination();
    await Tone.loaded();
    return piano;
  }
}
