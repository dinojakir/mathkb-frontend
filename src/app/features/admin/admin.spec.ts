import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth';
import { DEV_ADMIN_EMAIL, DEV_ADMIN_PASSWORD } from '../../core/auth/dev/mock-auth.gateway';
import { DocumentRepository, TagRepository } from '../../core/data-access';
import { MemoryStorage } from '../../core/storage/key-value-storage';
import { HeaderComponent } from '../../shared/header.component';
import { buttonByText, createAppHarness, currentUrl, el, settle, text, typeInto } from '../../testing/app-test-harness';

const signedInAuthStorage = () =>
  new MemoryStorage(true, { 'mathkb:dev-auth-session:v1': JSON.stringify({ email: DEV_ADMIN_EMAIL }) });

describe('admin sign-in and navigation', () => {
  it('redirects anonymous visitors from the editor to sign-in', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/admin/documents/new');
    await settle(harness);
    expect(currentUrl()).toBe('/admin/login?returnUrl=%2Fadmin%2Fdocuments%2Fnew');
    expect(text(harness, 'h1')).toEqual(['Welcome back.']);
    expect(text(harness, '.metadata-note')[0]).toContain('Development-only sign-in');
  });

  it('rejects wrong credentials', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/admin/login');
    await settle(harness);
    typeInto(el<HTMLInputElement>(harness, 'input[type=email]'), DEV_ADMIN_EMAIL);
    typeInto(el<HTMLInputElement>(harness, 'input[type=password]'), 'nope');
    buttonByText(harness, 'Sign in to MathKB').click();
    await settle(harness);
    expect(text(harness, '.form-error')).toEqual(['Unable to sign in. Check your credentials and try again.']);
    expect(currentUrl()).toBe('/admin/login');
  });

  it('signs in with the development account and returns to the requested page', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/admin/documents/seed-3/edit');
    await settle(harness);
    typeInto(el<HTMLInputElement>(harness, 'input[type=email]'), DEV_ADMIN_EMAIL);
    typeInto(el<HTMLInputElement>(harness, 'input[type=password]'), DEV_ADMIN_PASSWORD);
    buttonByText(harness, 'Sign in to MathKB').click();
    await settle(harness);
    expect(currentUrl()).toBe('/admin/documents/seed-3/edit');
    expect(el<HTMLInputElement>(harness, '.metadata-panel input').value).toBe('Pythagorean Theorem');
  });

  it('keeps the session across a reload and signs out from the header', async () => {
    const authStorage = new MemoryStorage(true);
    let harness = await createAppHarness({ authStorage });
    await firstValueFrom(TestBed.inject(AuthService).signIn({ email: DEV_ADMIN_EMAIL, password: DEV_ADMIN_PASSWORD }));

    harness = await createAppHarness({ authStorage });
    await harness.navigateByUrl('/admin/documents/new');
    await settle(harness);
    expect(currentUrl()).toBe('/admin/documents/new');

    const header = TestBed.createComponent(HeaderComponent);
    header.detectChanges();
    const signOut = Array.from((header.nativeElement as HTMLElement).querySelectorAll('button')).find(b => b.textContent === 'Sign out')!;
    signOut.click();
    await settle(harness);
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(currentUrl()).toBe('/');
  });
});

describe('AdminEditorComponent', () => {
  const fillNew = (harness: Awaited<ReturnType<typeof createAppHarness>>) => {
    typeInto(el<HTMLInputElement>(harness, '.metadata-panel input'), 'Cauchy Sequences');
    typeInto(el<HTMLTextAreaElement>(harness, '.metadata-panel textarea'), 'Sequences whose terms get close.');
    const tagInput = el<HTMLInputElement>(harness, '.tag-input input');
    typeInto(tagInput, 'Completeness');
    tagInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  };

  it('saves a draft that survives a reload', async () => {
    const storage = new MemoryStorage(true);
    let harness = await createAppHarness({ storage, authStorage: signedInAuthStorage() });
    await harness.navigateByUrl('/admin/documents/new');
    await settle(harness);
    expect(text(harness, '.autosave-indicator')).toEqual(['Not saved yet']);
    fillNew(harness);
    buttonByText(harness, 'Save draft').click();
    await settle(harness);

    expect(currentUrl()).toMatch(/^\/admin\/documents\/id-\d+\/edit$/);
    const savedUrl = currentUrl();
    const id = savedUrl.split('/')[3];
    expect(text(harness, '.autosave-indicator')).toEqual(['Saved locally']);
    expect(await firstValueFrom(TestBed.inject(TagRepository).getBySlug('completeness'))).not.toBeNull();

    harness = await createAppHarness({ storage, authStorage: signedInAuthStorage(), idPrefix: 'reload' });
    await harness.navigateByUrl(savedUrl);
    await settle(harness);
    expect(el<HTMLInputElement>(harness, '.metadata-panel input').value).toBe('Cauchy Sequences');
    expect(el<HTMLSelectElement>(harness, '.metadata-panel select').value).toBe('analysis');
    expect(text(harness, '.editor-tags button')).toEqual(['calculus ×', 'theorem ×', 'completeness ×']);
    const stored = await firstValueFrom(TestBed.inject(DocumentRepository).getById(id));
    expect(stored).toMatchObject({ status: 'draft', summary: 'Sequences whose terms get close.' });

    typeInto(el<HTMLInputElement>(harness, '.metadata-panel input'), 'Cauchy Sequences (revised)');
    await settle(harness);
    expect(text(harness, '.autosave-indicator')).toEqual(['Unsaved changes']);
  });

  it('publishes and opens the public article', async () => {
    const harness = await createAppHarness({ authStorage: signedInAuthStorage() });
    await harness.navigateByUrl('/admin/documents/new');
    await settle(harness);
    fillNew(harness);
    buttonByText(harness, 'Publish').click();
    await settle(harness);
    expect(currentUrl()).toBe('/article/cauchy-sequences');
    expect(text(harness, 'h1')).toEqual(['Cauchy Sequences']);
  });

  it('edits an existing document with its category selected by id', async () => {
    const harness = await createAppHarness({ authStorage: signedInAuthStorage() });
    await harness.navigateByUrl('/admin/documents/seed-5/edit');
    await settle(harness);
    expect(el<HTMLSelectElement>(harness, '.metadata-panel select').value).toBe('algebra');
    expect(text(harness, '.editor-tags button')).toEqual(['linear algebra ×', 'matrices ×']);
    typeInto(el<HTMLInputElement>(harness, '.metadata-panel input'), 'Eigenvalues');
    buttonByText(harness, 'Publish').click();
    await settle(harness);
    expect(currentUrl()).toBe('/article/eigenvalues-eigenvectors');
    expect(text(harness, 'h1')).toEqual(['Eigenvalues']);
  });

  it('shows not found for an unknown document id', async () => {
    const harness = await createAppHarness({ authStorage: signedInAuthStorage() });
    await harness.navigateByUrl('/admin/documents/missing/edit');
    await settle(harness);
    expect(text(harness, 'h1')).toEqual(['Document not found']);
  });

  it('reports validation errors instead of saving', async () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const harness = await createAppHarness({ authStorage: signedInAuthStorage() });
    await harness.navigateByUrl('/admin/documents/new');
    await settle(harness);
    buttonByText(harness, 'Save draft').click();
    expect(alert).toHaveBeenCalledWith('Please provide a title and category.');
    expect(currentUrl()).toBe('/admin/documents/new');
    alert.mockRestore();
  });
});
