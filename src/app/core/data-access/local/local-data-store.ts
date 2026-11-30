import { Injectable, inject, signal } from '@angular/core';
import { StorageWriteError } from '../data-access-error';
import { KeyValueStorage, MemoryStorage } from '../../storage/key-value-storage';
import { migrate } from './migrations';
import {
  CURRENT_SCHEMA_VERSION, DataSnapshot, StorageEnvelope, isCurrentEnvelope, isVersionedEnvelope, storageKey, versionFromKey
} from './storage-schema';
import { CLOCK, KEY_VALUE_STORAGE, SEED_DATA, STORAGE_MIGRATIONS } from './tokens';

export type StoreLoadOutcome = 'loaded' | 'seeded' | 'migrated' | 'recovered' | 'memory-only';

@Injectable()
export class LocalDataStore {
  private readonly clock = inject(CLOCK);
  private readonly seed = inject(SEED_DATA);
  private readonly migrations = inject(STORAGE_MIGRATIONS);
  private storage: KeyValueStorage = inject(KEY_VALUE_STORAGE);
  private readonly key = storageKey(CURRENT_SCHEMA_VERSION);
  private snapshot: DataSnapshot;

  readonly outcome = signal<StoreLoadOutcome>('loaded');
  recoveryBackupKey: string | null = null;

  constructor() {
    this.snapshot = this.load();
    if (!this.storage.persistent) this.outcome.set('memory-only');
  }

  read(): Readonly<DataSnapshot> {
    return this.snapshot;
  }

  write<T>(mutate: (draft: DataSnapshot) => T): T {
    const draft = structuredClone(this.snapshot);
    const result = mutate(draft);
    this.persist(draft);
    this.snapshot = draft;
    return result;
  }

  private load(): DataSnapshot {
    const raw = this.storage.getItem(this.key);
    if (raw !== null) {
      const parsed = tryParse(raw);
      if (isCurrentEnvelope(parsed)) {
        this.outcome.set('loaded');
        return toSnapshot(parsed);
      }
      return this.recoverFromUnreadable(raw);
    }

    const migrated = this.migrateFromOlderVersion();
    if (migrated) return migrated;

    this.outcome.set('seeded');
    return this.writeInitial(structuredClone(this.seed));
  }

  private recoverFromUnreadable(raw: string): DataSnapshot {
    const backupKey = `${this.key}:corrupt:${this.clock().toISOString()}`;
    try {
      this.storage.setItem(backupKey, raw);
    } catch {
      console.warn('[MathKB] Stored data is unreadable and could not be backed up. Changes will not be saved.');
      this.storage = new MemoryStorage(false);
      return structuredClone(this.seed);
    }
    console.warn(`[MathKB] Stored data was unreadable. A copy was saved under "${backupKey}".`);
    this.recoveryBackupKey = backupKey;
    this.outcome.set('recovered');
    return this.writeInitial(structuredClone(this.seed));
  }

  private migrateFromOlderVersion(): DataSnapshot | null {
    const older = this.storage
      .keys()
      .map(key => ({ key, version: versionFromKey(key) }))
      .filter((k): k is { key: string; version: number } => k.version !== null && k.version < CURRENT_SCHEMA_VERSION)
      .sort((a, b) => b.version - a.version);

    for (const { key, version } of older) {
      const parsed = tryParse(this.storage.getItem(key) ?? '');
      if (!isVersionedEnvelope(parsed) || parsed.schemaVersion !== version) continue;
      try {
        const upgraded = migrate(parsed, CURRENT_SCHEMA_VERSION, this.migrations);
        if (!isCurrentEnvelope(upgraded)) throw new Error('Migrated data failed validation.');
        this.outcome.set('migrated');
        return this.writeInitial(toSnapshot(upgraded));
      } catch (error) {
        console.warn(`[MathKB] Could not migrate "${key}"; it has been left unchanged.`, error);
      }
    }
    return null;
  }

  private writeInitial(snapshot: DataSnapshot): DataSnapshot {
    try {
      this.persist(snapshot);
    } catch {
      console.warn('[MathKB] Local storage rejected the initial write. Changes will not be saved.');
      this.storage = new MemoryStorage(false);
    }
    return snapshot;
  }

  private persist(snapshot: DataSnapshot): void {
    const envelope: StorageEnvelope = { schemaVersion: CURRENT_SCHEMA_VERSION, savedAt: this.clock().toISOString(), ...snapshot };
    try {
      this.storage.setItem(this.key, JSON.stringify(envelope));
    } catch (error) {
      throw new StorageWriteError(error);
    }
  }
}

function tryParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function toSnapshot(envelope: { documents: unknown; categories: unknown; tags: unknown }): DataSnapshot {
  const { documents, categories, tags } = envelope as DataSnapshot;
  return { documents, categories, tags };
}
