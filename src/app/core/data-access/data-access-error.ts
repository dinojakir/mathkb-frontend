export type DataAccessErrorCode = 'not-found' | 'validation' | 'conflict' | 'storage-write';

export class DataAccessError extends Error {
  constructor(message: string, readonly code: DataAccessErrorCode, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'DataAccessError';
  }
}

export class NotFoundError extends DataAccessError {
  constructor(readonly entity: string, readonly key: string) {
    super(`${entity} "${key}" was not found.`, 'not-found');
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends DataAccessError {
  constructor(readonly field: string, message: string) {
    super(message, 'validation');
    this.name = 'ValidationError';
  }
}

export class ConflictError extends DataAccessError {
  constructor(readonly field: string, message: string) {
    super(message, 'conflict');
    this.name = 'ConflictError';
  }
}

export class StorageWriteError extends DataAccessError {
  constructor(cause: unknown) {
    super('Changes could not be saved to local storage.', 'storage-write', { cause });
    this.name = 'StorageWriteError';
  }
}
