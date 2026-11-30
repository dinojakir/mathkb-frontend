import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, of, throwError } from 'rxjs';
import { BrowserLocalStorage, KeyValueStorage, MemoryStorage } from '../../storage/key-value-storage';
import { AuthSession, Credentials } from '../../models';
import { AuthError } from '../auth-error';
import { AuthGateway } from '../auth.gateway';

export const DEV_ADMIN_EMAIL = 'admin@mathkb.local';
export const DEV_ADMIN_PASSWORD = 'MathKB-Dev-Only';

const SESSION_KEY = 'mathkb:dev-auth-session:v1';

export const MOCK_AUTH_STORAGE = new InjectionToken<KeyValueStorage>('MATHKB_MOCK_AUTH_STORAGE', {
  providedIn: 'root',
  factory: () => BrowserLocalStorage.tryCreate() ?? new MemoryStorage(false)
});

const devSession = (): AuthSession => ({
  user: { email: DEV_ADMIN_EMAIL, displayName: 'Development Administrator', roles: ['admin'] }
});

@Injectable()
export class MockAuthGateway extends AuthGateway {
  readonly isDevelopmentOnly = true;
  private readonly storage = inject(MOCK_AUTH_STORAGE);

  signIn(credentials: Credentials): Observable<AuthSession> {
    return defer(() => {
      const emailMatches = credentials.email.trim().toLowerCase() === DEV_ADMIN_EMAIL;
      if (!emailMatches || credentials.password !== DEV_ADMIN_PASSWORD) {
        return throwError(() => new AuthError('invalid-credentials', 'Invalid email or password.'));
      }
      const session = devSession();
      try {
        this.storage.setItem(SESSION_KEY, JSON.stringify({ email: DEV_ADMIN_EMAIL }));
      } catch {
      }
      return of(session);
    });
  }

  signOut(): Observable<void> {
    return defer(() => {
      this.storage.removeItem(SESSION_KEY);
      return of(undefined);
    });
  }

  restore(): Observable<AuthSession | null> {
    return defer(() => {
      try {
        const stored = JSON.parse(this.storage.getItem(SESSION_KEY) ?? 'null');
        return of(stored?.email === DEV_ADMIN_EMAIL ? devSession() : null);
      } catch {
        return of(null);
      }
    });
  }
}
