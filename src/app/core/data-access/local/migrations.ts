import { VersionedEnvelope } from './storage-schema';

export interface Migration {
  from: number;
  to: number;
  migrate(envelope: VersionedEnvelope): VersionedEnvelope;
}

export const MIGRATIONS: readonly Migration[] = [];

export function migrate(envelope: VersionedEnvelope, target: number, migrations: readonly Migration[]): VersionedEnvelope {
  let current = envelope;
  while (current.schemaVersion < target) {
    const step = migrations.find(m => m.from === current.schemaVersion);
    if (!step || step.to !== step.from + 1) throw new Error(`No migration from schema v${current.schemaVersion}.`);
    current = step.migrate(current);
    if (current.schemaVersion !== step.to) throw new Error(`Migration to v${step.to} produced v${current.schemaVersion}.`);
  }
  return current;
}
