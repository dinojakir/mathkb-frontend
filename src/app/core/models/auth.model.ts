export interface Credentials {
  email: string;
  password: string;
}

export interface AuthUser {
  email: string;
  displayName: string;
  roles: readonly 'admin'[];
}

export interface AuthSession {
  user: AuthUser;
  expiresAt?: string;
}
