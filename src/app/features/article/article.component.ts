import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, combineLatest, from, map, switchMap, tap } from 'rxjs';
import { MarkdownService } from '../../core/markdown.service';
import { ArticleView, DocumentListItem, KnowledgeBaseService } from '../../core/services';
@Component({selector:'mk-article',standalone:true,imports:[RouterLink,DatePipe],template:`
@if(view(); as v){<div class="article-breadcrumb"><a routerLink="/">⌂</a><span>/</span><a [routerLink]="v.category ? ['/categories', v.category.slug] : ['/browse']">{{v.category?.name}}</a><span>/</span><span>{{v.document.title}}</span></div><div class="article-layout"><article class="article-content"><div class="article-kicker"><span class="category-pill">{{v.category?.name}}</span>@for(tag of v.tags;track tag.id){<span class="mini-tag">{{tag.name}}</span>}</div><h1>{{v.document.title}}</h1><div class="article-meta"><span class="author-avatar">∑</span><span>MathKB Editorial</span><span class="meta-dot">·</span><span>Updated {{v.document.updatedAt | date:'MMM d, y'}}</span><span class="meta-dot">·</span><span>{{v.readingMinutes}} min read</span></div><div class="article-rule"></div><div class="markdown-body" [innerHTML]="rendered()"></div><div class="article-feedback"><span>Was this explanation helpful?</span><button (click)="feedback='Thanks for your feedback!'">↑ Yes</button><button (click)="feedback='Thanks — we will work to improve it.'">↓ Not quite</button><span class="feedback-message">{{feedback}}</span></div></article><aside class="article-aside"><div class="aside-sticky"><div class="aside-heading">ON THIS PAGE</div><a href="#statement" class="toc-active">Statement</a><a href="#proof">Proof</a><a href="#consequences">Consequences</a><a href="#see-also">See also</a><div class="aside-divider"></div><div class="aside-heading">CONCEPTS</div><div class="tag-cloud">@for(tag of concepts();track tag.id){<a [routerLink]="['/tags',tag.slug]">{{tag.name}}</a>}</div><div class="aside-divider"></div><div class="aside-heading">RELATED DOCUMENTS</div>@for(doc of related();track doc.id){<a class="related-card" [routerLink]="['/article',doc.slug]"><span class="related-symbol">∑</span><span>{{doc.title}}</span><span>→</span></a>}</div></aside></div>}@else if(notFound()){<div class="loading-state"><h1>Document not found</h1><p class="muted">The document you are looking for does not exist or is no longer published.</p><a routerLink="/browse" class="button button-outline">Browse documents</a></div>}@else{<div class="loading-state">Loading document…</div>}`})
export class ArticleComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly kb = inject(KnowledgeBaseService);
  private readonly markdown = inject(MarkdownService);

  readonly view = signal<ArticleView | null>(null);
  readonly notFound = signal(false);
  readonly rendered = signal('');
  readonly related = signal<DocumentListItem[]>([]);
  readonly concepts = toSignal(this.kb.popularTags(8), { initialValue: [] });
  feedback = '';

  constructor() {
    this.route.paramMap
      .pipe(
        map(params => params.get('slug') ?? ''),
        tap(() => {
          this.view.set(null);
          this.notFound.set(false);
          this.rendered.set('');
          this.related.set([]);
        }),
        switchMap(slug => this.kb.getArticle(slug)),
        switchMap(view => {
          if (!view) {
            this.notFound.set(true);
            return EMPTY;
          }
          this.view.set(view);
          return combineLatest([from(this.markdown.render(view.document.content)), this.kb.relatedTo(view.document, 3)]);
        }),
        takeUntilDestroyed()
      )
      .subscribe(([html, related]) => {
        this.rendered.set(html);
        this.related.set(related);
      });
  }
}
