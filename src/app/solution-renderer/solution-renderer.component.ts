import { Component, ElementRef, AfterViewInit, ViewEncapsulation, input, viewChild, output, inject, signal } from '@angular/core';
import { CompleteChord } from 'harmony-ts';

import { init, playNotes, releaseAll } from './player';
import { noteId, toMei } from './mei';
import { RendererService } from '../renderer/renderer.service';

@Component({
  selector: 'harmony-ts-demo-solution-renderer',
  templateUrl: './solution-renderer.component.html',
  styleUrls: [ './solution-renderer.component.scss' ],
  // the score SVG is inserted outside of Angular's templating, so its styles can't be emulated-scoped
  encapsulation: ViewEncapsulation.None,
})
export class SolutionRendererComponent implements AfterViewInit {

  readonly result = input<CompleteChord[]>(undefined);

  readonly score = viewChild<ElementRef<HTMLElement>>('score');

  readonly delete = output();

  protected readonly error = signal('');

  private readonly renderer = inject(RendererService);

  // note ids need to be unique across all the solutions on the page
  private readonly prefix = 's' + Math.random().toString(36)
    .substring(2, 12);

  async ngAfterViewInit() {
    try {
      // Verovio output is generated locally from our own MEI, so it's safe to insert directly
      this.score().nativeElement.innerHTML = await this.renderer.render(toMei(this.result(), this.prefix));
    } catch (e) {
      this.error.set('Could not render solution: ' + e);
    }
  }

  private highlight(chord: number, on: boolean) {
    for(let voice = 0; voice < 4; voice++) {
      this.score().nativeElement.querySelector('#' + noteId(this.prefix, voice, chord))?.classList.toggle('playing', on);
    }
  }

  async play() {
    await init();
    for(let tick = 0; tick <= this.result().length; tick++) {
      setTimeout((x, chord) => {
        releaseAll();

        this.highlight(x - 1, false);
        if(chord !== undefined) {
          this.highlight(x, true);
          playNotes(chord.voices);
        }
      }, tick * 1000, tick, this.result()[tick]);
    }
  }

}
