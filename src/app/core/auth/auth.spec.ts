import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { MemoryStorage } from '../storage/key-value-storage';
import { AuthError } from './auth-error';
import { AuthService } from './auth.service';
import { adminGuard, safeAdminReturnUrl } from './admin.guard';
import { DEV_ADMIN_EMAIL, DEV_ADMIN_PASSWORD } from './dev/mock-auth.gateway';
import { provideTestAuth } from './testing';

@Component({ template: 'protected' })
class ProtectedPage {}
@Component({ template: 'login' })
class LoginPage {}

describe('authentication', () => {
  let storage: MemoryStorage;
  const setup = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideTestAuth(storage),
        provideRouter([
          { path: 'admin/login', component: LoginPage },
          { path: 'admin/documents/:id/edit', component: ProtectedPage, canActivate: [adminGuard] }
        ])
      ]
    });
    return TestBed.inject(AuthService);
  };
  beforeEach(() => (storage = new MemoryStorage(true)));

  describe('MockAuthGateway via AuthService', () => {
    it('is flagged as development-only', () => expect(setup().isDevelopmentOnly).toBe(true));

    it('accepts only the fixed development credentials', async () => {
      const auth = setup();
      await expect(firstValueFrom(auth.signIn({ email: DEV_ADMIN_EMAIL, password: 'wrong' }))).rejects.toMatchObject({ code: 'invalid-credentials' });
      await expect(firstValueFrom(auth.signIn({ email: 'other@mathkb.local', password: DEV_ADMIN_PASSWORD }))).rejects.toBeInstanceOf(AuthError);
      expect(auth.isAuthenticated()).toBe(false);
      const session = await firstValueFrom(auth.signIn({ email: ' Admin@MathKB.local ', password: DEV_ADMIN_PASSWORD }));
      expect(session.user).toMatchObject({ email: 'admin@mathkb.local', roles: ['admin'] });
      expect(auth.isAuthenticated()).toBe(true);
      expect(auth.isAdmin()).toBe(true);
    });

    it('restores the session after a reload and clears it on sign-out', async () => {
      await firstValueFrom(setup().signIn({ email: DEV_ADMIN_EMAIL, password: DEV_ADMIN_PASSWORD }));
      const reloaded = setup();
      await firstValueFrom(reloaded.whenReady());
      expect(reloaded.isAdmin()).toBe(true);
      await firstValueFrom(reloaded.signOut());
      expect(reloaded.isAuthenticated()).toBe(false);
      const again = setup();
      await firstValueFrom(again.whenReady());
      expect(again.isAuthenticated()).toBe(false);
    });

    it('ignores a tampered or corrupted stored session', async () => {
      storage.setItem('mathkb:dev-auth-session:v1', '{oops');
      const auth = setup();
      await firstValueFrom(auth.whenReady());
      expect(auth.isAuthenticated()).toBe(false);
      storage.setItem('mathkb:dev-auth-session:v1', JSON.stringify({ email: 'attacker@example.com' }));
      const other = setup();
      await firstValueFrom(other.whenReady());
      expect(other.isAuthenticated()).toBe(false);
    });
  });

  describe('adminGuard', () => {
    it('redirects anonymous visitors to sign-in with a return URL', async () => {
      setup();
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/admin/documents/42/edit');
      expect(TestBed.inject(Router).url).toBe('/admin/login?returnUrl=%2Fadmin%2Fdocuments%2F42%2Fedit');
    });

    it('lets an administrator through', async () => {
      const auth = setup();
      await firstValueFrom(auth.signIn({ email: DEV_ADMIN_EMAIL, password: DEV_ADMIN_PASSWORD }));
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/admin/documents/42/edit');
      expect(TestBed.inject(Router).url).toBe('/admin/documents/42/edit');
      expect(harness.routeNativeElement?.textContent).toContain('protected');
    });
  });

  it('only accepts in-app admin return URLs', () => {
    expect(safeAdminReturnUrl('/admin/documents/1/edit')).toBe('/admin/documents/1/edit');
    for (const unsafe of [null, '', 'https://evil.example', '//evil.example', '/browse', '/admin/login?x=1']) {
      expect(safeAdminReturnUrl(unsafe)).toBe('/admin/documents/new');
    }
  });
});
