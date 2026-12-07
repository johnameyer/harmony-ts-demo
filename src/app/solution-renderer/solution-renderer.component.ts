import { Component, ElementRef, AfterViewInit, ViewEncapsulation, input, viewChild, output, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CompleteChord } from 'harmony-ts';
import { Observable, auditTime, catchError, distinctUntilChanged, EMPTY, filter, from, startWith, switchMap } from 'rxjs';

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

  private playing: number | undefined;

  ngAfterViewInit() {
    const container = this.score().nativeElement;
    const widths = new Observable<number>(subscriber => {
      const observer = new ResizeObserver(() => subscriber.next(container.clientWidth));
      observer.observe(container);
      return () => observer.disconnect();
    });

    // Render to fit the available width, and again whenever it changes, so the score wraps instead of shrinking
    widths.pipe(
      // while resizing, re-render with the latest width at most every 150ms
      auditTime(150),
      // but render the initial width straight away
      startWith(container.clientWidth),
      filter(width => width > 0),
      distinctUntilChanged(),
      // a newer width discards any render still in flight
      switchMap(width => from(this.renderer.render(this.mei(), width)).pipe(
        catchError(error => {
          this.error.set('Could not render solution: ' + error);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(svg => {
      // Verovio output is generated locally from our own MEI, so it's safe to insert directly
      container.innerHTML = svg;
      this.error.set('');
      if(this.playing !== undefined) {
        this.highlight(this.playing, true);
      }
    });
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
