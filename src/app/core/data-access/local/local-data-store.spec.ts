import { TestBed } from '@angular/core/testing';
import { KeyValueStorage, MemoryStorage, BrowserLocalStorage } from '../../storage/key-value-storage';
import { LocalDataStore } from './local-data-store';
import { Migration } from './migrations';
import { DataSnapshot, storageKey } from './storage-schema';
import { CLOCK, KEY_VALUE_STORAGE, SEED_DATA, STORAGE_MIGRATIONS } from './tokens';
import { StorageWriteError } from '../data-access-error';

const NOW = new Date('2026-01-15T12:00:00.000Z');
const KEY = storageKey(1);
const seed: DataSnapshot = {
  categories: [{ id: 'c1', slug: 'c1', name: 'C1' }],
  tags: [{ id: 't1', slug: 't1', name: 't1' }],
  documents: []
};
const userData: DataSnapshot = { ...seed, categories: [{ id: 'mine', slug: 'mine', name: 'Mine' }] };
const envelope = (data: DataSnapshot, version = 1) => JSON.stringify({ schemaVersion: version, savedAt: NOW.toISOString(), ...data });

function createStore(storage: KeyValueStorage, migrations: Migration[] = []): LocalDataStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      LocalDataStore,
      { provide: KEY_VALUE_STORAGE, useValue: storage },
      { provide: SEED_DATA, useValue: seed },
      { provide: CLOCK, useValue: () => NOW },
      { provide: STORAGE_MIGRATIONS, useValue: migrations }
    ]
  });
  return TestBed.inject(LocalDataStore);
}

class FlakyStorage extends MemoryStorage {
  failWrites = false;
  constructor(initial: Record<string, string> = {}) {
    super(true, initial);
  }
  override setItem(key: string, value: string): void {
    if (this.failWrites) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    super.setItem(key, value);
  }
}

describe('LocalDataStore', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('seeds and persists when storage is empty', () => {
    const storage = new MemoryStorage(true);
    const store = createStore(storage);
    expect(store.outcome()).toBe('seeded');
    expect(store.read()).toEqual(seed);
    expect(JSON.parse(storage.getItem(KEY)!)).toMatchObject({ schemaVersion: 1, ...seed });
  });

  it('loads existing data and never replaces it with seed data', () => {
    const storage = new MemoryStorage(true, { [KEY]: envelope(userData) });
    const store = createStore(storage);
    expect(store.outcome()).toBe('loaded');
    expect(store.read()).toEqual(userData);
    expect(storage.getItem(KEY)).toBe(envelope(userData));
  });

  it('keeps data that the user emptied instead of re-seeding it', () => {
    const empty: DataSnapshot = { documents: [], categories: [], tags: [] };
    const store = createStore(new MemoryStorage(true, { [KEY]: envelope(empty) }));
    expect(store.read()).toEqual(empty);
  });

  it('backs up corrupted JSON before seeding', () => {
    const storage = new MemoryStorage(true, { [KEY]: '{not json' });
    const store = createStore(storage);
    expect(store.outcome()).toBe('recovered');
    expect(store.recoveryBackupKey).toBe(`${KEY}:corrupt:${NOW.toISOString()}`);
    expect(storage.getItem(store.recoveryBackupKey!)).toBe('{not json');
    expect(store.read()).toEqual(seed);
  });

  it('treats structurally invalid data as corrupted', () => {
    const invalid = JSON.stringify({ schemaVersion: 1, documents: [{ id: 1 }], categories: [], tags: [] });
    const storage = new MemoryStorage(true, { [KEY]: invalid });
    const store = createStore(storage);
    expect(store.outcome()).toBe('recovered');
    expect(storage.getItem(store.recoveryBackupKey!)).toBe(invalid);
  });

  it('does not overwrite unreadable data that it cannot back up', () => {
    const storage = new FlakyStorage({ [KEY]: '{not json' });
    storage.failWrites = true;
    const store = createStore(storage);
    expect(store.outcome()).toBe('memory-only');
    expect(store.read()).toEqual(seed);
    store.write(d => d.tags.push({ id: 'x', slug: 'x', name: 'x' }));
    expect(storage.getItem(KEY)).toBe('{not json');
  });

  it('falls back to memory when the browser rejects storage', () => {
    expect(BrowserLocalStorage.tryCreate(() => { throw new DOMException('denied', 'SecurityError'); })).toBeNull();
    expect(BrowserLocalStorage.tryCreate(() => undefined)).toBeNull();
    const store = createStore(new MemoryStorage(false));
    expect(store.outcome()).toBe('memory-only');
    expect(store.read()).toEqual(seed);
  });

  it('continues in memory when the initial write fails', () => {
    const storage = new FlakyStorage();
    storage.failWrites = true;
    const store = createStore(storage);
    expect(store.outcome()).toBe('memory-only');
    expect(() => store.write(d => d.documents.push())).not.toThrow();
  });

  it('keeps the previous state when a later write fails', () => {
    const storage = new FlakyStorage();
    const store = createStore(storage);
    storage.failWrites = true;
    expect(() => store.write(d => d.tags.push({ id: 'x', slug: 'x', name: 'x' }))).toThrow(StorageWriteError);
    expect(store.read().tags).toEqual(seed.tags);
    expect(JSON.parse(storage.getItem(KEY)!).tags).toEqual(seed.tags);
  });

  it('isolates the stored snapshot from mutations inside a failed write', () => {
    const store = createStore(new MemoryStorage(true));
    expect(() =>
      store.write(d => {
        d.tags.length = 0;
        throw new Error('boom');
      })
    ).toThrow('boom');
    expect(store.read().tags).toEqual(seed.tags);
  });

  describe('migrations', () => {
    const v0 = JSON.stringify({ schemaVersion: 0, docs: [], cats: userData.categories, tags: [] });
    const v0toV1: Migration = {
      from: 0,
      to: 1,
      migrate: e => ({ schemaVersion: 1, savedAt: '', documents: e['docs'], categories: e['cats'], tags: e['tags'] })
    };

    it('upgrades older data, writes it under the current key and keeps the old key', () => {
      const storage = new MemoryStorage(true, { [storageKey(0)]: v0 });
      const store = createStore(storage, [v0toV1]);
      expect(store.outcome()).toBe('migrated');
      expect(store.read().categories).toEqual(userData.categories);
      expect(storage.getItem(storageKey(0))).toBe(v0);
      expect(JSON.parse(storage.getItem(KEY)!).schemaVersion).toBe(1);
    });

    it('prefers current data over older data', () => {
      const storage = new MemoryStorage(true, { [storageKey(0)]: v0, [KEY]: envelope(seed) });
      expect(createStore(storage, [v0toV1]).outcome()).toBe('loaded');
    });

    it('leaves data untouched and seeds when no migration path exists', () => {
      const storage = new MemoryStorage(true, { [storageKey(0)]: v0 });
      const store = createStore(storage, []);
      expect(store.outcome()).toBe('seeded');
      expect(storage.getItem(storageKey(0))).toBe(v0);
    });

    it('rejects a migration whose result fails validation', () => {
      const broken: Migration = { from: 0, to: 1, migrate: () => ({ schemaVersion: 1 }) };
      const storage = new MemoryStorage(true, { [storageKey(0)]: v0 });
      expect(createStore(storage, [broken]).outcome()).toBe('seeded');
      expect(storage.getItem(storageKey(0))).toBe(v0);
    });

    it('ignores data from a newer schema version', () => {
      const v2 = JSON.stringify({ schemaVersion: 2 });
      const storage = new MemoryStorage(true, { [storageKey(2)]: v2 });
      expect(createStore(storage).outcome()).toBe('seeded');
      expect(storage.getItem(storageKey(2))).toBe(v2);
    });

    it('ignores backup keys when looking for older data', () => {
      const storage = new MemoryStorage(true, { [`${storageKey(0)}:corrupt:x`]: v0 });
      expect(createStore(storage, [v0toV1]).outcome()).toBe('seeded');
    });
  });
});
