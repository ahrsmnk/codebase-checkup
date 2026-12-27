import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core'
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'
import { FormsModule } from '@angular/forms'
import { catchError, EMPTY, switchMap, timer } from 'rxjs'
import { LibraryApi, Member } from './library-api'

const REFRESH = 15_000

@Component({
  imports: [FormsModule],
  template: `
    @if (member(); as member) {
      <h1>{{ member.name }}</h1>
      <ul>
        @for (loan of member.loans; track loan.id) {
          <li>{{ loan.title }}, back until {{ loan.until }}</li>
        } @empty {
          <li>No loans.</li>
        }
      </ul>
      <form (ngSubmit)="save()">
        <label>Note for the team <textarea name="note" [(ngModel)]="note"></textarea></label>
        <button>Save</button>
      </form>
    }
    <p role="status">{{ message() }}</p>
  `
})
export class MemberPage {
  readonly id = input.required<string>()
  readonly member = signal<Member | null>(null)
  readonly note = signal('')
  readonly message = signal('')
  private readonly api = inject(LibraryApi)
  private readonly destroyed = inject(DestroyRef)

  constructor() {
    toObservable(this.id)
      .pipe(
        switchMap((id) => timer(0, REFRESH).pipe(switchMap(() => this.api.member(id).pipe(catchError(() => this.failed()))))),
        takeUntilDestroyed()
      )
      .subscribe((member) => this.member.set(member))
    effect(() => this.note.set(this.member()?.note ?? ''))
  }

  save() {
    this.message.set('')
    this.api
      .saveNote(this.id(), this.note())
      .pipe(takeUntilDestroyed(this.destroyed))
      .subscribe({ next: () => this.message.set('Saved.'), error: () => this.message.set('The note is not saved. Try again.') })
  }

  private failed() {
    this.message.set('The member could not be loaded. The next try is in a few seconds.')
    return EMPTY
  }
}
