import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthError, AuthService, safeAdminReturnUrl } from '../../core/auth';
@Component({selector:'mk-admin-login',standalone:true,imports:[FormsModule,RouterLink],template:`<section class="login-wrap"><div class="login-card"><div class="login-mark">∑</div><div class="eyebrow">MATHKB ADMINISTRATION</div><h1>Welcome back.</h1><p class="muted">Sign in to manage the mathematics library.</p><form (ngSubmit)="submit()"><label>Email address<input type="email" name="email" [(ngModel)]="email" required autocomplete="username" placeholder="admin@example.com"></label><label>Password<input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password" placeholder="Enter your password"></label>@if(error){<p class="form-error">{{error}}</p>}@if(isDevelopmentOnly){<p class="metadata-note" role="note"><span>ⓘ</span> Development-only sign-in. It provides no real security and will be replaced when backend authentication is available.</p>}<button class="button button-primary full-width" [disabled]="loading">{{loading?'Signing in…':'Sign in to MathKB →'}}</button></form><a routerLink="/" class="back-link">← Back to the library</a></div></section>`})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly isDevelopmentOnly = this.auth.isDevelopmentOnly;
  email = '';
  password = '';
  error = '';
  loading = false;

  submit(): void {
    this.loading = true;
    this.error = '';
    this.auth.signIn({ email: this.email, password: this.password }).subscribe({
      next: () => this.router.navigateByUrl(safeAdminReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))),
      error: (error: unknown) => {
        this.error = error instanceof AuthError && error.code === 'invalid-credentials'
          ? 'Unable to sign in. Check your credentials and try again.'
          : 'Sign-in is currently unavailable. Please try again.';
        this.loading = false;
      }
    });
  }
}
