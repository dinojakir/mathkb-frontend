export type AuthErrorCode = 'invalid-credentials' | 'unavailable';

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
