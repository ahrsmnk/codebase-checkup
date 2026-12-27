import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { Router } from '@angular/router'

export interface Member {
  id: number
  name: string
  note: string
  loans: { id: number; title: string; until: string }[]
}

@Injectable({ providedIn: 'root' })
export class LibraryApi {
  private readonly http = inject(HttpClient)
  private readonly router = inject(Router)

  signInTarget = () => this.router.parseUrl('/sign-in')
  me = () => this.http.get<{ role: string }>('/api/me')
  members = (search: string) => this.http.get<Pick<Member, 'id' | 'name'>[]>('/api/members', { params: { q: search } })
  member = (id: string) => this.http.get<Member>(`/api/members/${encodeURIComponent(id)}`)
  saveNote = (id: string, note: string) => this.http.put<void>(`/api/members/${encodeURIComponent(id)}/note`, { note })
  takeBack = (copy: string) => this.http.post<void>('/api/returns', { copy })
}
