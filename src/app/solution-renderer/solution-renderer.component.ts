import { Component, ElementRef, AfterViewInit, ViewEncapsulation, input, viewChild, output, inject, signal, computed, DestroyRef } from '@angular/core';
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

  private readonly destroyRef = inject(DestroyRef);

  // note ids need to be unique across all the solutions on the page
  private readonly prefix = 's' + Math.random().toString(36)
    .substring(2, 12);

  private readonly mei = computed(() => toMei(this.result(), this.prefix));

  private renderedWidth = 0;

  private latestRender = 0;

  private playing: number | undefined;

  ngAfterViewInit() {
    // Re-render to fit whenever the available width changes, so the score wraps instead of shrinking
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      // the first render happens straight away, later ones once resizing has settled
      timer = setTimeout(() => this.render(), this.renderedWidth ? 150 : 0);
    });
    observer.observe(this.score().nativeElement);
    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      clearTimeout(timer);
    });
  }

  private async render() {
    const container = this.score().nativeElement;
    const width = container.clientWidth;
    if(!width || width === this.renderedWidth) {
      return;
    }
    this.renderedWidth = width;
    const request = ++this.latestRender;
    try {
      const svg = await this.renderer.render(this.mei(), width);
      if(request !== this.latestRender) {
        // superseded by a render at a newer width
        return;
      }
      // Verovio output is generated locally from our own MEI, so it's safe to insert directly
      container.innerHTML = svg;
      this.error.set('');
      if(this.playing !== undefined) {
        this.highlight(this.playing, true);
      }
    } catch (e) {
      if(request === this.latestRender) {
        // let the next resize retry
        this.renderedWidth = 0;
        this.error.set('Could not render solution: ' + e);
      }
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
        this.playing = chord !== undefined ? x : undefined;
        if(chord !== undefined) {
          this.highlight(x, true);
          playNotes(chord.voices);
        }
      }, tick * 1000, tick, this.result()[tick]);
    }
  }

}
