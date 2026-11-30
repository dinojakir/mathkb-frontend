import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
@Component({selector:'mk-admin-login',standalone:true,imports:[FormsModule,RouterLink],template:`<section class="login-wrap"><div class="login-card"><div class="login-mark">∑</div><div class="eyebrow">MATHKB ADMINISTRATION</div><h1>Welcome back.</h1><p class="muted">Sign in to manage the mathematics library.</p><form (ngSubmit)="submit()"><label>Email address<input type="email" name="email" [(ngModel)]="email" required autocomplete="username" placeholder="admin@example.com"></label><label>Password<input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password" placeholder="Enter your password"></label>@if(error){<p class="form-error">{{error}}</p>}<button class="button button-primary full-width" [disabled]="loading">{{loading?'Signing in…':'Sign in to MathKB →'}}</button></form><a routerLink="/" class="back-link">← Back to the library</a></div></section>`})
export class AdminLoginComponent {
 private auth=inject(AuthService);private router=inject(Router);email='';password='';error='';loading=false;
 submit(){this.loading=true;this.error='';this.auth.login(this.email,this.password).subscribe({next:()=>this.router.navigate(['/admin/documents/new']),error:()=>{this.error='Unable to sign in. Check your credentials and try again.';this.loading=false;}});}
}
