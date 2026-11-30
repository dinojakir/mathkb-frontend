export interface KeyValueStorage {
  readonly persistent: boolean;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  keys(): string[];
}

export class BrowserLocalStorage implements KeyValueStorage {
  readonly persistent = true;

  private constructor(private readonly storage: Storage) {}

  static tryCreate(source: () => Storage | undefined = () => globalThis.localStorage): BrowserLocalStorage | null {
    try {
      const storage = source();
      if (!storage) return null;
      const probe = '__mathkb_probe__';
      storage.setItem(probe, probe);
      storage.removeItem(probe);
      return new BrowserLocalStorage(storage);
    } catch {
      return null;
    }
  }

  getItem(key: string): string | null {
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    this.storage.setItem(key, value);
  }

  removeItem(key: string): void {
    try {
      this.storage.removeItem(key);
    } catch {
    }
  }

  keys(): string[] {
    try {
      return Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i)).filter((k): k is string => k !== null);
    } catch {
      return [];
    }
  }
}

export class MemoryStorage implements KeyValueStorage {
  private readonly map = new Map<string, string>();

  constructor(readonly persistent = false, initial: Record<string, string> = {}) {
    for (const [k, v] of Object.entries(initial)) this.map.set(k, v);
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  keys(): string[] {
    return [...this.map.keys()];
  }
}
