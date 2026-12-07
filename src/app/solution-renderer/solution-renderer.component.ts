import { Component, ElementRef, AfterViewInit, ViewEncapsulation, input, viewChild, output, inject, signal, computed, DestroyRef, WritableSignal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { CompleteChord } from 'harmony-ts';
import { Observable, Subject, auditTime, catchError, combineLatest, distinctUntilChanged, EMPTY, filter, finalize, from, map, startWith, switchMap, take, tap, timer } from 'rxjs';

import { PlayerService } from './player.service';
import { chordNoteIds, toMei } from './mei';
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

  protected readonly renderError = signal('');

  protected readonly playError = signal('');

  private readonly renderer = inject(RendererService);

  private readonly player = inject(PlayerService);

  private readonly destroyRef = inject(DestroyRef);

  // note ids need to be unique across all the solutions on the page
  private readonly prefix = 's' + Math.random().toString(36)
    .substring(2, 12);

  private readonly mei = toObservable(computed(() => toMei(this.result(), this.prefix)));

  private playing: number | undefined;

  private readonly playRequests = new Subject<void>();

  constructor() {
    // Each Play restarts from the first chord, and deleting the solution stops playback
    this.playRequests.pipe(
      tap(() => this.playError.set('')),
      switchMap(() => from(this.player.load()).pipe(
        // one chord a second, then a final tick to let the last chord ring before stopping
        switchMap(() => timer(0, 1000).pipe(take(this.result().length + 1))),
        map(tick => tick < this.result().length ? tick : undefined),
        // also stops the sound and highlight if interrupted
        finalize(() => this.sound(undefined)),
        this.reportErrorTo(this.playError, 'load sounds'),
      )),
      takeUntilDestroyed(),
    ).subscribe(chord => this.sound(chord));
  }

  ngAfterViewInit() {
    // Render to fit the available width, and again whenever it or the solution changes, so the score wraps instead of shrinking
    combineLatest([ this.mei, this.observeWidth(this.score().nativeElement) ]).pipe(
      // a newer render discards any still in flight
      switchMap(([ mei, width ]) => from(this.renderer.render(mei, width)).pipe(
        this.reportErrorTo(this.renderError, 'render solution'),
      )),
      takeUntilDestroyed(this.destroyRef),
    )
      .subscribe(svg => this.show(svg));
  }

  play() {
    this.playRequests.next();
  }

  /** The element's width: straight away, then the latest at most every 150ms while it's being resized. */
  private observeWidth(element: HTMLElement) {
    return new Observable<number>(subscriber => {
      const observer = new ResizeObserver(() => subscriber.next(element.clientWidth));
      observer.observe(element);
      return () => observer.disconnect();
    }).pipe(
      auditTime(150),
      startWith(element.clientWidth),
      filter(width => width > 0),
      distinctUntilChanged(),
    );
  }

  /** Records an error in `error` and stops, rather than ending the stream it's in. */
  private reportErrorTo<T>(error: WritableSignal<string>, action: string) {
    return catchError<T, Observable<never>>(cause => {
      error.set(`Could not ${action}: ${cause}`);
      return EMPTY;
    });
  }

  private show(svg: string) {
    // Verovio output is generated locally from our own MEI, so it's safe to insert directly
    this.score().nativeElement.innerHTML = svg;
    this.renderError.set('');
    // the new SVG has lost any highlight
    this.setPlaying(this.playing);
  }

  /** Plays and highlights the given chord, stopping whichever was playing. */
  private sound(chord: number | undefined) {
    this.player.releaseAll();
    this.setPlaying(chord);
    if(chord !== undefined) {
      this.player.play(this.result()[chord].voices);
    }
  }

  private setPlaying(chord: number | undefined) {
    this.highlight(this.playing, false);
    this.playing = chord;
    this.highlight(chord, true);
  }

  private highlight(chord: number | undefined, on: boolean) {
    if(chord === undefined) {
      return;
    }
    for(const id of chordNoteIds(this.prefix, chord)) {
      this.score().nativeElement.querySelector('#' + id)?.classList.toggle('playing', on);
    }
  }

}
