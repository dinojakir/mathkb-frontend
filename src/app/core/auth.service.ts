import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse } from './models';
@Injectable({providedIn:'root'})
export class AuthService {
  private readonly tokenKey = 'mathkb_access_token';
  readonly isAuthenticated = signal<boolean>(!!this.token());
  constructor(private http: HttpClient) {}
  token(): string | null { return typeof localStorage === 'undefined' ? null : localStorage.getItem(this.tokenKey); }
  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', {email,password}).pipe(tap(result => {localStorage.setItem(this.tokenKey,result.accessToken);this.isAuthenticated.set(true);}));
  }
  logout(): void { localStorage.removeItem(this.tokenKey); this.isAuthenticated.set(false); }
}
