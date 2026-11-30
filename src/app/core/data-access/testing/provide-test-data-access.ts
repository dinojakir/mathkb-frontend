import { Provider } from '@angular/core';
import { KeyValueStorage, MemoryStorage } from '../../storage/key-value-storage';
import { provideLocalDataAccess } from '../local/provide-local-data-access';
import { DataSnapshot } from '../local/storage-schema';
import { CLOCK, ID_GENERATOR, KEY_VALUE_STORAGE, SEED_DATA } from '../local/tokens';
import { SEED_SNAPSHOT } from '../local/seed-data';

export const TEST_NOW = new Date('2026-01-15T12:00:00.000Z');

export interface TestDataAccessOptions {
  storage?: KeyValueStorage;
  seed?: DataSnapshot;
  now?: () => Date;
  idPrefix?: string;
}

export function provideTestDataAccess(options: TestDataAccessOptions = {}): Provider[] {
  let next = 0;
  return [
    provideLocalDataAccess(),
    { provide: KEY_VALUE_STORAGE, useValue: options.storage ?? new MemoryStorage(true) },
    { provide: SEED_DATA, useValue: options.seed ?? SEED_SNAPSHOT },
    { provide: CLOCK, useValue: options.now ?? (() => TEST_NOW) },
    { provide: ID_GENERATOR, useValue: () => `${options.idPrefix ?? 'id'}-${++next}` }
  ];
}
