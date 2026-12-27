import { Component } from '@angular/core'
import { RouterLink, RouterOutlet } from '@angular/router'

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <nav><a routerLink="/returns">Returns</a> <a routerLink="/members">Members</a></nav>
    <main><router-outlet /></main>
  `
})
export class App {}
