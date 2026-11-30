import { InjectionToken } from '@angular/core';
import { BrowserLocalStorage, KeyValueStorage, MemoryStorage } from '../../storage/key-value-storage';
import { MIGRATIONS, Migration } from './migrations';
import { DataSnapshot } from './storage-schema';
import { SEED_SNAPSHOT } from './seed-data';

export const CLOCK = new InjectionToken<() => Date>('MATHKB_CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date()
});

export const ID_GENERATOR = new InjectionToken<() => string>('MATHKB_ID_GENERATOR', {
  providedIn: 'root',
  factory: () => () =>
    globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
});

export const KEY_VALUE_STORAGE = new InjectionToken<KeyValueStorage>('MATHKB_KEY_VALUE_STORAGE', {
  providedIn: 'root',
  factory: () => BrowserLocalStorage.tryCreate() ?? new MemoryStorage(false)
});

export const SEED_DATA = new InjectionToken<DataSnapshot>('MATHKB_SEED_DATA', {
  providedIn: 'root',
  factory: () => SEED_SNAPSHOT
});

export const STORAGE_MIGRATIONS = new InjectionToken<readonly Migration[]>('MATHKB_STORAGE_MIGRATIONS', {
  providedIn: 'root',
  factory: () => MIGRATIONS
});
