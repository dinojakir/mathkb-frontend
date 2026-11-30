import { Observable } from 'rxjs';
import { AuthSession, Credentials } from '../models';

export abstract class AuthGateway {
  abstract readonly isDevelopmentOnly: boolean;
  abstract signIn(credentials: Credentials): Observable<AuthSession>;
  abstract signOut(): Observable<void>;
  abstract restore(): Observable<AuthSession | null>;
}
