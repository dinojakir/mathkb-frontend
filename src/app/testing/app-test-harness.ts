import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { provideTestAuth } from '../core/auth/testing';
import { TestDataAccessOptions, provideTestDataAccess } from '../core/data-access/testing/provide-test-data-access';
import { MemoryStorage } from '../core/storage/key-value-storage';

export interface AppTestOptions extends TestDataAccessOptions {
  authStorage?: MemoryStorage;
  providers?: Provider[];
}

export async function createAppHarness(options: AppTestOptions = {}): Promise<RouterTestingHarness> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideTestDataAccess(options),
      provideTestAuth(options.authStorage ?? new MemoryStorage(true)),
      ...(options.providers ?? [])
    ]
  });
  return RouterTestingHarness.create();
}

export async function settle(harness: RouterTestingHarness, ms = 0): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise(resolve => setTimeout(resolve, ms));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
  }
}

export function text(harness: RouterTestingHarness, selector: string): string[] {
  const root = harness.routeNativeElement as HTMLElement;
  return Array.from(root.querySelectorAll(selector)).map(el => el.textContent?.replace(/\s+/g, ' ').trim() ?? '');
}

export function el<T extends HTMLElement = HTMLElement>(harness: RouterTestingHarness, selector: string): T {
  const found = (harness.routeNativeElement as HTMLElement).querySelector<T>(selector);
  if (!found) throw new Error(`No element matches ${selector}`);
  return found;
}

export function buttonByText(harness: RouterTestingHarness, label: string): HTMLButtonElement {
  const button = Array.from((harness.routeNativeElement as HTMLElement).querySelectorAll('button')).find(b =>
    b.textContent?.replace(/\s+/g, ' ').trim().startsWith(label)
  );
  if (!button) throw new Error(`No button labelled ${label}`);
  return button;
}

export function typeInto(input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
}

export const currentUrl = () => TestBed.inject(Router).url;
