import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ResolveFn, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { map, of, switchMap, take, tap } from 'rxjs';
import { BranchView, BrowseCriteria, BrowseResult, BrowseSort, KnowledgeBaseService } from '../../core/services';

const BRANCH_PAGE_SIZE = 10;
const EMPTY_RESULT: BrowseResult = { items: [], total: 0, page: 1, pageSize: BRANCH_PAGE_SIZE, category: null, tag: null, unknownFilter: false };

export const branchTitle: ResolveFn<string> = route =>
  inject(KnowledgeBaseService)
    .branch(route.paramMap.get('slug') ?? '')
    .pipe(take(1), map(view => (view ? `${view.category.name} · MathKB` : 'Branch not found · MathKB')));

@Component({selector:'mk-branch',standalone:true,imports:[RouterLink,FormsModule,DatePipe],template:`
@if(branch(); as b){<div class="article-breadcrumb"><a routerLink="/">⌂</a><span>/</span><span>{{b.category.name}}</span></div>
<section class="branch-hero"><span class="branch-symbol">{{b.category.symbol}}</span><div><div class="eyebrow">BRANCH OF MATHEMATICS</div><h1>{{b.category.name}}</h1><p class="muted">{{b.documentCount}} {{b.documentCount===1?'document':'documents'}}</p></div></section>
<div class="branch-body">@if(b.topics.length){<div class="topic-chips" role="group" aria-label="Filter by topic"><button class="topic-chip" [class.selected]="!tagSlug()" (click)="setTopic('')">All</button>@for(topic of b.topics;track topic.id){<button class="topic-chip" [class.selected]="tagSlug()===topic.slug" (click)="setTopic(topic.slug)">{{topic.name}}<small>{{topic.documentCount}}</small></button>}</div>}
<div class="browse-toolbar"><label class="search-field"><span>⌕</span><input [ngModel]="term()" (ngModelChange)="setTerm($event)" [placeholder]="'Search in ' + b.category.name + '…'" [attr.aria-label]="'Search in ' + b.category.name"/></label><button class="sort-button" (click)="toggleSort()">↕ <span>{{sort()==='newest'?'Newest first':'Relevance'}}</span></button></div>
<div class="results-caption"><span>Showing <strong>{{result().items.length}}</strong> of {{result().total}} results</span><span>{{topicLabel()}}</span></div>
<div class="document-list">@for(doc of result().items;track doc.id){<a class="document-row" [routerLink]="['/article',doc.slug]"><div class="document-symbol">{{doc.symbol||'∑'}}</div><div class="document-main"><div class="document-title-row"><h3>{{doc.title}}</h3><span class="document-date">{{doc.updatedAt | date:'MMM d, y'}} <span>↗</span></span></div><p>{{doc.summary}}</p>@if(doc.tags.length){<div class="document-tags">@for(tag of doc.tags;track tag.id){<span class="mini-tag">{{tag.name}}</span>}</div>}</div></a>}@empty{<div class="empty-state"><span>⌕</span>@if(hasFilters()){<h3>No documents found</h3><p>Try a different search term or clear your filters.</p><button class="button button-outline" (click)="clearFilters()">Clear filters</button>}@else{<h3>No documents yet</h3><p>Nothing has been published in {{b.category.name}} yet.</p>}</div>}</div>
@if(pageCount()>1){<div class="pagination"><span>Page {{result().page}} of {{pageCount()}}</span><div><button [disabled]="result().page<=1" (click)="goToPage(result().page-1)">← Previous</button>@for(p of pageNumbers();track p){<button [class.page-current]="p===result().page" [attr.aria-current]="p===result().page?'page':null" (click)="goToPage(p)">{{p}}</button>}<button [disabled]="result().page>=pageCount()" (click)="goToPage(result().page+1)">Next →</button></div></div>}</div>
}@else if(notFound()){<div class="loading-state"><h1>Branch not found</h1><p class="muted">The branch you are looking for does not exist.</p><a routerLink="/" class="button button-outline">Back to home</a></div>}@else{<div class="loading-state">Loading branch…</div>}`})
export class BranchComponent {
  private readonly kb = inject(KnowledgeBaseService);
  private readonly route = inject(ActivatedRoute);

  readonly slug = signal('');
  readonly branch = signal<BranchView | null>(null);
  readonly notFound = signal(false);
  readonly term = signal('');
  readonly tagSlug = signal('');
  readonly sort = signal<BrowseSort>('newest');
  readonly page = signal(1);

  private readonly criteria = computed<BrowseCriteria>(() => ({
    categorySlug: this.slug(),
    tagSlug: this.tagSlug() || undefined,
    search: this.term(),
    sort: this.sort(),
    page: this.page(),
    pageSize: BRANCH_PAGE_SIZE
  }));

  readonly result = toSignal(
    toObservable(this.criteria).pipe(switchMap(c => (c.categorySlug ? this.kb.browse(c) : of(EMPTY_RESULT)))),
    { initialValue: EMPTY_RESULT }
  );
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.result().total / this.result().pageSize)));
  readonly pageNumbers = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));
  readonly hasFilters = computed(() => !!this.term() || !!this.tagSlug());
  readonly topicLabel = computed(() => this.branch()?.topics.find(t => t.slug === this.tagSlug())?.name ?? 'All topics');

  constructor() {
    this.route.paramMap
      .pipe(
        map(params => params.get('slug') ?? ''),
        tap(slug => {
          this.slug.set(slug);
          this.branch.set(null);
          this.notFound.set(false);
          this.term.set('');
          this.tagSlug.set('');
          this.page.set(1);
        }),
        switchMap(slug => this.kb.branch(slug)),
        takeUntilDestroyed()
      )
      .subscribe(view => {
        this.branch.set(view);
        this.notFound.set(!view);
      });
  }

  setTerm(value: string): void { this.term.set(value); this.page.set(1); }
  setTopic(slug: string): void { this.tagSlug.set(slug); this.page.set(1); }
  clearFilters(): void { this.term.set(''); this.tagSlug.set(''); this.page.set(1); }
  toggleSort(): void { this.sort.update(s => (s === 'newest' ? 'relevance' : 'newest')); this.page.set(1); }
  goToPage(page: number): void { this.page.set(Math.min(Math.max(1, page), this.pageCount())); }
}
