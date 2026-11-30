import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, take, tap } from 'rxjs';
import { AuthSession, Credentials } from '../models';
import { AuthGateway } from './auth.gateway';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly gateway = inject(AuthGateway);
  private readonly sessionState = signal<AuthSession | null>(null);

  readonly session = this.sessionState.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionState() !== null);
  readonly isAdmin = computed(() => this.sessionState()?.user.roles.includes('admin') ?? false);
  readonly isDevelopmentOnly = this.gateway.isDevelopmentOnly;

  private readonly restored$ = this.gateway.restore().pipe(
    catchError(() => of(null)),
    tap(session => this.sessionState.set(session)),
    map(() => undefined),
    shareReplay(1)
  );

  constructor() {
    this.restored$.subscribe();
  }

  whenReady(): Observable<void> {
    return this.restored$.pipe(take(1));
  }

  signIn(credentials: Credentials): Observable<AuthSession> {
    return this.gateway.signIn(credentials).pipe(tap(session => this.sessionState.set(session)));
  }

  signOut(): Observable<void> {
    return this.gateway.signOut().pipe(
      catchError(() => of(undefined)),
      tap(() => this.sessionState.set(null))
    );
  }
}
