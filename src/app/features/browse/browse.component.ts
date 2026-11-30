import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { combineLatest, switchMap } from 'rxjs';
import { BrowseCriteria, BrowseResult, BrowseSort, KnowledgeBaseService } from '../../core/services';

export const BROWSE_PAGE_SIZE = 10;
const EMPTY_RESULT: BrowseResult = { items: [], total: 0, page: 1, pageSize: BROWSE_PAGE_SIZE, category: null, tag: null, unknownFilter: false };

@Component({selector:'mk-browse',standalone:true,imports:[RouterLink,FormsModule,DatePipe],template:`
<section class="page-heading"><div class="eyebrow">THE MATHKB COLLECTION</div><h1>Browse <span class="gradient-text">documents</span></h1><p class="muted">Explore carefully curated explanations, definitions, and proofs.</p></section>
<div class="browse-layout"><aside class="filter-sidebar"><div class="sidebar-title">Categories <span>⌘</span></div><button class="filter-item" [class.selected]="!categorySlug()" (click)="setCategory('')"><span>▦</span> All documents <small>{{stats()?.articles ?? 0}}</small></button>@for(cat of categories();track cat.id){<button class="filter-item" [class.selected]="categorySlug()===cat.slug" (click)="setCategory(cat.slug)"><span>▧</span>{{cat.name}}<small>{{cat.documentCount}}</small></button>}<div class="sidebar-divider"></div><div class="sidebar-title">Popular tags</div><div class="tag-cloud">@for(tag of tags();track tag.id){<button [class.tag-active]="tagSlug()===tag.slug" (click)="setTag(tag.slug)">{{tag.name}}</button>}</div><button class="clear-filters" (click)="clearFilters()">Clear all filters ↗</button></aside>
<section class="results-area"><div class="browse-toolbar"><label class="search-field"><span>⌕</span><input [ngModel]="term()" (ngModelChange)="setTerm($event)" placeholder="Search mathematics…" aria-label="Search documents"/><kbd>⌘ K</kbd></label><button class="sort-button" (click)="toggleSort()">↕ <span>{{sort()==='newest'?'Newest first':'Relevance'}}</span></button></div><div class="results-caption"><span>Showing <strong>{{result().items.length}}</strong> of {{result().total}} results</span><span>{{categoryLabel()}} <span class="blue">·</span> Updated recently</span></div>
<div class="document-list">@for(doc of result().items;track doc.id){<a class="document-row" [routerLink]="['/article',doc.slug]"><div class="document-symbol">{{doc.symbol||'∑'}}</div><div class="document-main"><div class="document-title-row"><h3>{{doc.title}}</h3><span class="document-date">{{doc.updatedAt | date:'MMM d, y'}} <span>↗</span></span></div><p>{{doc.summary}}</p><div class="document-tags"><span class="category-pill">{{doc.category?.name}}</span>@for(tag of doc.tags;track tag.id){<span class="mini-tag">{{tag.name}}</span>}</div></div></a>}@empty{<div class="empty-state"><span>⌕</span><h3>No documents found</h3><p>Try a different search term or clear your filters.</p><button class="button button-outline" (click)="clearFilters()">Clear filters</button></div>}</div>
<div class="pagination"><span>Page {{result().page}} of {{pageCount()}}</span><div><button [disabled]="result().page<=1" (click)="goToPage(result().page-1)">← Previous</button>@for(p of pageNumbers();track p){<button [class.page-current]="p===result().page" [attr.aria-current]="p===result().page?'page':null" (click)="goToPage(p)">{{p}}</button>}<button [disabled]="result().page>=pageCount()" (click)="goToPage(result().page+1)">Next →</button></div></div></section></div>`})
export class BrowseComponent {
  private readonly kb = inject(KnowledgeBaseService);
  private readonly route = inject(ActivatedRoute);

  readonly term = signal('');
  readonly categorySlug = signal('');
  readonly tagSlug = signal('');
  readonly sort = signal<BrowseSort>('newest');
  readonly page = signal(1);

  readonly categories = toSignal(this.kb.categoriesWithCounts(), { initialValue: [] });
  readonly tags = toSignal(this.kb.popularTags(8), { initialValue: [] });
  readonly stats = toSignal(this.kb.stats());

  private readonly criteria = computed<BrowseCriteria>(() => ({
    search: this.term(),
    categorySlug: this.categorySlug() || undefined,
    tagSlug: this.tagSlug() || undefined,
    sort: this.sort(),
    page: this.page(),
    pageSize: BROWSE_PAGE_SIZE
  }));

  readonly result = toSignal(toObservable(this.criteria).pipe(switchMap(c => this.kb.browse(c))), { initialValue: EMPTY_RESULT });
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.result().total / this.result().pageSize)));
  readonly pageNumbers = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));
  readonly categoryLabel = computed(() => this.result().category?.name ?? (this.categorySlug() ? 'Unknown category' : 'All categories'));

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(takeUntilDestroyed())
      .subscribe(([params, query]) => {
        const slug = params.get('slug') ?? '';
        const path = this.route.snapshot.routeConfig?.path ?? '';
        this.categorySlug.set(path.startsWith('categories') ? slug : '');
        this.tagSlug.set(path.startsWith('tags') ? slug : '');
        this.term.set(query.get('q') ?? '');
        this.page.set(1);
      });
  }

  setTerm(value: string): void { this.term.set(value); this.page.set(1); }
  setCategory(slug: string): void { this.categorySlug.set(slug); this.tagSlug.set(''); this.page.set(1); }
  setTag(slug: string): void { this.tagSlug.update(current => (current === slug ? '' : slug)); this.page.set(1); }
  clearFilters(): void { this.categorySlug.set(''); this.tagSlug.set(''); this.term.set(''); this.page.set(1); }
  toggleSort(): void { this.sort.update(s => (s === 'newest' ? 'relevance' : 'newest')); this.page.set(1); }
  goToPage(page: number): void { this.page.set(Math.min(Math.max(1, page), this.pageCount())); }
}
