import { Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { LibraryApi } from './library-api'

@Component({
  imports: [FormsModule],
  template: `
    <h1>Take books back</h1>
    <form (ngSubmit)="takeBack()">
      <label>Number on the book <input name="copy" [(ngModel)]="copy" required /></label>
      <button>Take back</button>
    </form>
    <ul>
      @for (done of returned(); track done) {
        <li>{{ done }} is back.</li>
      }
    </ul>
  `
})
export class ReturnsPage {
  private readonly api = inject(LibraryApi)
  readonly copy = signal('')
  readonly returned = signal<string[]>([])

  takeBack() {
    const copy = this.copy().trim()
    if (!copy || this.returned().includes(copy)) return
    this.api.takeBack(copy)
    this.returned.update((all) => [copy, ...all])
    this.copy.set('')
  }
}
