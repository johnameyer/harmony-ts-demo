import { Component, ElementRef, AfterViewInit, ViewEncapsulation, input, viewChild, output, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CompleteChord } from 'harmony-ts';
import { Observable, Subject, auditTime, catchError, distinctUntilChanged, EMPTY, filter, finalize, from, map, startWith, switchMap, take, timer } from 'rxjs';

import { PlayerService } from './player.service';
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

  readonly result = input.required<CompleteChord[]>();

  readonly score = viewChild.required<ElementRef<HTMLElement>>('score');

  readonly delete = output();

  protected readonly error = signal('');

  private readonly renderer = inject(RendererService);

  private readonly player = inject(PlayerService);

  private readonly destroyRef = inject(DestroyRef);

  // note ids need to be unique across all the solutions on the page
  private readonly prefix = 's' + Math.random().toString(36)
    .substring(2, 12);

  private readonly mei = computed(() => toMei(this.result(), this.prefix));

  private playing: number | undefined;

  private readonly playRequests = new Subject<void>();

  constructor() {
    // Each Play restarts from the first chord, and deleting the solution stops playback
    this.playRequests.pipe(
      switchMap(() => from(this.player.load()).pipe(
        // one chord a second, then a final tick to let the last chord ring before stopping
        switchMap(() => timer(0, 1000).pipe(take(this.result().length + 1))),
        map(tick => tick < this.result().length ? tick : undefined),
        // also stops the sound and highlight if interrupted
        finalize(() => this.sound(undefined)),
        catchError(error => {
          this.error.set('Could not load sounds: ' + error);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(),
    ).subscribe(chord => this.sound(chord));
  }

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

  play() {
    this.playRequests.next();
  }

  /** Plays and highlights the given chord, stopping whichever was playing. */
  private sound(chord: number | undefined) {
    this.player.releaseAll();
    if(this.playing !== undefined) {
      this.highlight(this.playing, false);
    }
    this.playing = chord;
    if(chord !== undefined) {
      this.highlight(chord, true);
      this.player.play(this.result()[chord].voices);
    }
  }

}
