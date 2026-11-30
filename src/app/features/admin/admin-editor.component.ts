import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DataAccessError } from '../../core/data-access';
import { MarkdownService } from '../../core/markdown.service';
import { Category } from '../../core/models';
import { DocumentAuthoringService, DocumentDraft } from '../../core/services';
@Component({selector:'mk-admin-editor',standalone:true,imports:[FormsModule,RouterLink],template:`
@if(notFound){<div class="loading-state"><h1>Document not found</h1><p class="muted">No document exists with this id.</p><a routerLink="/admin/documents/new" class="button button-outline">Create a new document</a></div>}@else{<div class="admin-page"><div class="admin-topline"><div><a routerLink="/" class="back-icon">←</a><span class="admin-title">{{id?'Edit document':'New document'}}</span><span class="admin-badge">ADMIN</span></div><div class="admin-actions"><button class="button button-ghost" (click)="previewMode=!previewMode">◉ Preview</button><button class="button button-outline" (click)="save(false)" [disabled]="saving">Save draft</button><button class="button button-primary" (click)="save(true)" [disabled]="saving">Publish ↗</button></div></div>
<div class="editor-layout"><aside class="metadata-panel"><label>Title <span class="required">*</span><input [(ngModel)]="title" placeholder="Document title"/></label><label>Short description<textarea [(ngModel)]="excerpt" rows="3" placeholder="A concise summary for search results…"></textarea></label><label>Category<select [(ngModel)]="category"><option value="">Select category</option>@for(cat of categories;track cat.id){<option [value]="cat.id">{{cat.name}}</option>}</select></label><label>Concepts<div class="tag-input"><input [(ngModel)]="tagDraft" (keydown.enter)="addTag($event)" placeholder="Add a concept…"/><button (click)="addTag()">+</button></div><div class="editor-tags">@for(tag of tags;track tag){<button (click)="removeTag(tag)">{{tag}} <span>×</span></button>}</div></label><div class="metadata-note"><span>ⓘ</span> Mathematical expressions can be written using LaTeX delimiters: <code>$…$</code> inline or <code>$$…$$</code> for display equations.</div></aside>
<section class="writing-panel"><div class="editor-tabs"><button [class.active]="!previewMode" (click)="previewMode=false">Markdown editor</button><button [class.active]="previewMode" (click)="previewMode=true">Live preview</button><span class="autosave-indicator"><i></i> {{saveStatus()}}</span></div>@if(!previewMode){<div class="format-toolbar"><button title="Bold" (click)="insert('**','**')"><b>B</b></button><button title="Italic" (click)="insert('*','*')"><i>I</i></button><button title="Heading" (click)="insert('## ','')">H₂</button><span></span><button title="Link" (click)="insert('[','](url)')">↗</button><button title="Inline math" (click)="insert('$','$')">ƒ(x)</button><button title="Display math" (click)="insert('$$\n','\n$$')">∑</button><button title="Bulleted list" (click)="insert('- ','')">☷</button></div><textarea #editor class="markdown-editor" [(ngModel)]="content" (ngModelChange)="renderPreview()" spellcheck="false" placeholder="## Introduction&#10;&#10;Start writing your mathematical explanation…&#10;&#10;Use $x^2$ for inline equations and $$ for display equations."></textarea><div class="editor-status"><span>Markdown</span><span>{{content.length}} characters</span><span>UTF-8</span></div>}@else{<div class="preview-pane"><div class="preview-label">LIVE DOCUMENT PREVIEW</div><h1>{{title||'Untitled document'}}</h1><p class="preview-excerpt">{{excerpt}}</p><div class="markdown-body" [innerHTML]="previewHtml"></div></div>}</section></div></div>}`})
export class AdminEditorComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authoring = inject(DocumentAuthoringService);
  private readonly markdown = inject(MarkdownService);

  id: string | null = null;
  categories: Category[] = [];
  title = '';
  excerpt = '';
  category = 'analysis';
  tags = ['calculus', 'theorem'];
  tagDraft = '';
  content = '## Statement\n\nWrite the statement of your theorem here.\n\n$$f(x)=\\int_a^x g(t)\\,dt$$\n\n## Proof\n\nAdd a clear, rigorous proof. Explain each step and define all notation.';
  previewMode = false;
  previewHtml = '';
  saving = false;
  notFound = false;
  private savedSnapshot: string | null = null;

  ngOnInit(): void {
    this.authoring.categoryOptions().subscribe(v => (this.categories = v));
    this.id = this.route.snapshot.paramMap.get('id');
    this.renderPreview();
    if (this.id) {
      this.authoring.load(this.id).subscribe(loaded => {
        if (!loaded) {
          this.notFound = true;
          return;
        }
        const d = loaded.document;
        this.title = d.title;
        this.excerpt = d.summary;
        this.category = d.categoryId;
        this.tags = loaded.tagNames;
        this.content = d.content;
        this.savedSnapshot = this.snapshot();
        this.renderPreview();
      });
    }
  }

  async renderPreview(): Promise<void> {
    this.previewHtml = await this.markdown.render(this.content);
  }

  insert(before: string, after: string): void {
    const area = document.querySelector<HTMLTextAreaElement>('.markdown-editor');
    if (!area) return;
    const start = area.selectionStart, end = area.selectionEnd, selected = this.content.slice(start, end);
    this.content = this.content.slice(0, start) + before + selected + after + this.content.slice(end);
    this.renderPreview();
  }

  addTag(event?: Event): void {
    event?.preventDefault();
    const tag = this.tagDraft.trim().toLowerCase();
    if (tag && !this.tags.includes(tag)) this.tags = [...this.tags, tag];
    this.tagDraft = '';
  }

  removeTag(tag: string): void {
    this.tags = this.tags.filter(t => t !== tag);
  }

  saveStatus(): string {
    if (this.saving) return 'Saving…';
    if (this.savedSnapshot === null) return 'Not saved yet';
    return this.snapshot() === this.savedSnapshot ? 'Saved locally' : 'Unsaved changes';
  }

  save(publish: boolean): void {
    if (!this.title.trim() || !this.category) {
      alert('Please provide a title and category.');
      return;
    }
    this.saving = true;
    const draft = this.draft();
    const request = publish ? this.authoring.publish(this.id, draft) : this.authoring.saveDraft(this.id, draft);
    request.subscribe({
      next: saved => {
        this.saving = false;
        this.savedSnapshot = this.snapshot();
        if (publish) {
          this.router.navigate(['/article', saved.slug]);
        } else if (this.id !== saved.id) {
          this.id = saved.id;
          this.router.navigate(['/admin/documents', saved.id, 'edit'], { replaceUrl: true });
        }
      },
      error: (error: unknown) => {
        this.saving = false;
        alert(error instanceof DataAccessError ? error.message : 'Could not save the document. Please try again.');
      }
    });
  }

  private draft(): DocumentDraft {
    return { title: this.title, summary: this.excerpt, content: this.content, categoryId: this.category, tagNames: this.tags };
  }

  private snapshot(): string {
    return JSON.stringify(this.draft());
  }
}
