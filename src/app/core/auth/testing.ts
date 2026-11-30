import { Provider } from '@angular/core';
import { MemoryStorage } from '../storage/key-value-storage';
import { MOCK_AUTH_STORAGE } from './dev/mock-auth.gateway';
import { provideMockAuth } from './dev/provide-mock-auth';

export function provideTestAuth(storage = new MemoryStorage(true)): Provider[] {
  return [provideMockAuth(), { provide: MOCK_AUTH_STORAGE, useValue: storage }];
}
