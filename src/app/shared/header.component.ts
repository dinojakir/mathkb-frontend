import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth';
@Component({selector:'mk-header',standalone:true,imports:[RouterLink,RouterLinkActive],template:`
<header class="topbar"><div class="topbar-inner"><a routerLink="/" class="brand"><span class="brand-mark">∑</span><span>MathKB</span></a><nav class="main-nav"><a routerLink="/" [routerLinkActiveOptions]="{exact:true}" routerLinkActive="active">Home</a><a routerLink="/browse" routerLinkActive="active">Browse</a><a routerLink="/browse" [queryParams]="{view:'categories'}">Categories</a><a routerLink="/browse" [queryParams]="{view:'tags'}">Tags</a><a href="#about">About</a></nav><div class="header-actions"><a class="icon-button" routerLink="/browse" aria-label="Search">⌕</a><button class="icon-button theme-toggle" (click)="toggleTheme()" aria-label="Toggle theme">☾</button>@if(auth.isAuthenticated()){<a routerLink="/admin/documents/new" class="avatar" title="Administrator">D</a><button class="text-button" (click)="logout()">Sign out</button>}@else{<a routerLink="/admin/login" class="button button-outline button-small">Sign in</a>}<button class="mobile-menu" (click)="menuOpen=!menuOpen" aria-label="Toggle navigation">☰</button></div></div>@if(menuOpen){<nav class="mobile-nav"><a routerLink="/">Home</a><a routerLink="/browse">Browse documents</a><a routerLink="/admin/login">Administrator</a></nav>}</header>`})
export class HeaderComponent {
 auth=inject(AuthService); private router=inject(Router); menuOpen=false;
 toggleTheme(){document.documentElement.classList.toggle('light-theme');}
 logout(){this.auth.signOut().subscribe(()=>this.router.navigate(['/']));}
}
