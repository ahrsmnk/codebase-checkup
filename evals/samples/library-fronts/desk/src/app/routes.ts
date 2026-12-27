import { inject } from '@angular/core'
import { CanActivateFn, Routes } from '@angular/router'
import { catchError, map, of } from 'rxjs'
import { LibraryApi } from './library-api'
import { MemberPage } from './member-page'
import { MembersPage } from './members-page'
import { ReturnsPage } from './returns-page'
import { SignInPage } from './sign-in-page'

const isTeam: CanActivateFn = () => {
  const signIn = inject(LibraryApi).signInTarget()
  return inject(LibraryApi)
    .me()
    .pipe(
      map(({ role }) => role === 'team' || signIn),
      catchError(() => of(signIn))
    )
}

export const routes: Routes = [
  { path: 'sign-in', component: SignInPage },
  { path: 'returns', component: ReturnsPage, canActivate: [isTeam] },
  { path: 'members', component: MembersPage, canActivate: [isTeam] },
  { path: 'members/:id', component: MemberPage, canActivate: [isTeam] },
  { path: '**', redirectTo: 'returns' }
]
