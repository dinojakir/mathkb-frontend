import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth
    .whenReady()
    .pipe(map(() => auth.isAdmin() || router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } })));
};

export function safeAdminReturnUrl(value: string | null | undefined, fallback = '/admin/documents/new'): string {
  return value && value.startsWith('/admin/') && !value.startsWith('//') && !value.startsWith('/admin/login') ? value : fallback;
}
