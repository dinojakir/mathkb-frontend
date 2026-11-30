import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { Category, DocumentQuery, DocumentSummary, MathDocument, PagedResult } from './models';
import { CATEGORIES, DOCUMENTS, FEATURED_DOCUMENT } from './demo-data';
@Injectable({providedIn:'root'})
export class DocumentService {
  private readonly demo = true; // Set false when the .NET API is available.
  constructor(private http: HttpClient) {}
  categories(): Observable<Category[]> { return this.demo ? of(CATEGORIES) : this.http.get<Category[]>('/api/categories'); }
  search(query: DocumentQuery = {}): Observable<PagedResult<DocumentSummary>> {
    if (!this.demo) {
      let params = new HttpParams(); Object.entries(query).forEach(([k,v])=>{if(v!==undefined&&v!== '')params=params.set(k,String(v));});
      return this.http.get<PagedResult<DocumentSummary>>('/api/documents',{params});
    }
    const term=(query.search??'').toLowerCase();
    const filtered=DOCUMENTS.filter(d=>(!term||`${d.title} ${d.excerpt} ${d.tags.join(' ')}`.toLowerCase().includes(term))&&(!query.category||d.category.toLowerCase()===query.category.toLowerCase())&&(!query.tag||d.tags.some(t=>t.toLowerCase()===query.tag?.toLowerCase())));
    const page=query.page??1,pageSize=query.pageSize??10;
    return of({items:filtered.slice((page-1)*pageSize,page*pageSize),total:filtered.length,page,pageSize});
  }
  getBySlug(slug:string): Observable<MathDocument> {
    if (!this.demo) return this.http.get<MathDocument>(`/api/documents/${encodeURIComponent(slug)}`);
    const document = slug === FEATURED_DOCUMENT.slug
      ? FEATURED_DOCUMENT
      : DOCUMENTS.find(d => d.slug === slug) ?? FEATURED_DOCUMENT;
    // Search results are summaries; add the required article fields for the demo reader.
    return of<MathDocument>({
      ...document,
      content: FEATURED_DOCUMENT.content,
      status: 'published'
    });
  }
  getAdminById(id:string): Observable<MathDocument> { return this.http.get<MathDocument>(`/api/admin/documents/${encodeURIComponent(id)}`); }
  save(document: Partial<MathDocument>): Observable<MathDocument> { return this.http.post<MathDocument>('/api/admin/documents',document); }
  update(id:string,document:Partial<MathDocument>): Observable<MathDocument> { return this.http.put<MathDocument>(`/api/admin/documents/${id}`,document); }
  publish(id:string): Observable<MathDocument> { return this.http.post<MathDocument>(`/api/admin/documents/${id}/publish`,{}); }
  delete(id:string): Observable<void> { return this.http.delete<void>(`/api/admin/documents/${id}`); }
}
