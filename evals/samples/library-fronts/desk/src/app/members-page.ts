import { Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { RouterLink } from '@angular/router'
import { LibraryApi, Member } from './library-api'

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Members</h1>
    <form (ngSubmit)="find()">
      <label>Name <input name="search" [(ngModel)]="search" required /></label>
      <button>Find</button>
    </form>
    <p role="status">{{ message }}</p>
    <ul>
      @for (member of members; track member.id) {
        <li><a [routerLink]="['/members', member.id]">{{ member.name }}</a></li>
      }
    </ul>
  `
})
export class MembersPage {
  private readonly api = inject(LibraryApi)
  search = ''
  message = ''
  members: Pick<Member, 'id' | 'name'>[] = []

  find() {
    this.message = 'Searching'
    this.api.members(this.search).subscribe({
      next: (found) => {
        this.members = found
        this.message = `${found.length} found`
      },
      error: () => (this.message = 'The search did not work. Try again.')
    })
  }
}
