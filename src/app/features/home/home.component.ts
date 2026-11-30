import { Component, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { KnowledgeBaseService } from '../../core/services';
@Component({selector:'mk-home',standalone:true,imports:[RouterLink,FormsModule,DatePipe,DecimalPipe],template:`
<section class="hero"><div class="hero-grid"></div><div class="hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span> THE MATHEMATICS LIBRARY</div><h1>Mathematics,<br><span class="gradient-text">clearly explained.</span></h1><p class="hero-description">A modern, open repository of mathematical knowledge — from first principles to the frontiers of research.</p><form class="hero-search" (ngSubmit)="search()"><span class="search-icon">⌕</span><input name="q" [(ngModel)]="term" placeholder="Search theorems, concepts, or topics…" aria-label="Search mathematics"/><button class="button button-primary">Search <span>→</span></button></form><div class="hero-hints"><span>Popular:</span>@for(tag of popularTags();track tag.id){<a [routerLink]="['/tags',tag.slug]">{{tag.name}}</a>}</div></div><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit-core">∫</div><span class="art-label label-one">e<sup>iπ</sup> + 1 = 0</span><span class="art-label label-two">f(x) = ∑ aₙxⁿ</span><span class="art-label label-three">∂²u / ∂t²</span><span class="art-dot dot-one"></span><span class="art-dot dot-two"></span></div></section>
<section class="stats-grid"><div class="stat-card"><span class="stat-icon">▤</span><strong>{{(stats()?.articles ?? 0) | number}}</strong><small>Articles</small></div><div class="stat-card"><span class="stat-icon">▦</span><strong>{{(stats()?.categories ?? 0) | number}}</strong><small>Categories</small></div><div class="stat-card"><span class="stat-icon">◇</span><strong>{{(stats()?.tags ?? 0) | number}}</strong><small>Tags</small></div><div class="stat-card"><span class="stat-icon">♧</span><strong>{{(stats()?.proofsAndTheorems ?? 0) | number}}</strong><small>Proofs &amp; theorems</small></div></section>
<section class="content-section"><div class="section-heading"><div><div class="eyebrow">EXPLORE THE LIBRARY</div><h2>Popular topics</h2><p class="muted">Find your next mathematical rabbit hole.</p></div><a routerLink="/browse" class="link-arrow">Browse all topics <span>→</span></a></div><div class="topic-grid">@for(category of categories();track category.id){<a class="topic-card" [routerLink]="['/categories',category.slug]"><span class="topic-symbol">{{category.symbol}}</span><span class="topic-name">{{category.name}}</span><span class="topic-count">{{category.documentCount}} articles</span><span class="topic-arrow">↗</span></a>}</div></section>
<section class="content-section latest-section"><div class="section-heading"><div><div class="eyebrow">RECENTLY UPDATED</div><h2>Fresh from the library</h2><p class="muted">Thoughtfully written notes, proofs, and explanations.</p></div><a routerLink="/browse" class="link-arrow">View all articles <span>→</span></a></div><div class="latest-grid">@for(doc of latest();track doc.id){<a class="latest-card" [routerLink]="['/article',doc.slug]"><div class="latest-top"><span class="document-symbol">{{doc.symbol}}</span><span class="category-pill">{{doc.category?.name}}</span></div><h3>{{doc.title}}</h3><p>{{doc.summary}}</p><div class="latest-meta"><span>{{doc.readingMinutes}} min read</span><span>{{doc.updatedAt | date:'MMM d, y'}}</span><span class="card-arrow">↗</span></div></a>}</div></section>
<section class="cta-panel" id="about"><div><div class="eyebrow">KNOWLEDGE WITHOUT BOUNDARIES</div><h2>Good mathematics is<br>worth sharing.</h2><p>Explore rigorous explanations, follow connections between ideas, and build your understanding one concept at a time.</p></div><a routerLink="/browse" class="button button-primary">Explore the library <span>→</span></a></section>`})
export class HomeComponent {
  private readonly kb = inject(KnowledgeBaseService);
  private readonly router = inject(Router);
  readonly categories = toSignal(this.kb.categoriesWithCounts(), { initialValue: [] });
  readonly latest = toSignal(this.kb.latest(3), { initialValue: [] });
  readonly popularTags = toSignal(this.kb.popularTags(4), { initialValue: [] });
  readonly stats = toSignal(this.kb.stats());
  term = '';

  search(): void {
    const q = this.term.trim();
    this.router.navigate(['/browse'], { queryParams: q ? { q } : {} });
  }
}
