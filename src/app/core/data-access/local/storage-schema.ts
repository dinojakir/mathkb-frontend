import { Category, MathDocument, Tag } from '../../models';

export const STORAGE_PREFIX = 'mathkb:data';
export const CURRENT_SCHEMA_VERSION = 1;

export function storageKey(version: number): string {
  return `${STORAGE_PREFIX}:v${version}`;
}

export function versionFromKey(key: string): number | null {
  const match = /^mathkb:data:v(\d+)$/.exec(key);
  return match ? Number(match[1]) : null;
}

export interface DataSnapshot {
  documents: MathDocument[];
  categories: Category[];
  tags: Tag[];
}

export interface StorageEnvelope extends DataSnapshot {
  schemaVersion: number;
  savedAt: string;
}

export interface VersionedEnvelope {
  schemaVersion: number;
  [field: string]: unknown;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === 'string';
const isOptionalString = (v: unknown) => v === undefined || isString(v);
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);

function isDocument(v: unknown): v is MathDocument {
  return (
    isObject(v) &&
    ['id', 'slug', 'title', 'summary', 'content', 'categoryId', 'createdAt', 'updatedAt'].every(k => isString(v[k])) &&
    isStringArray(v['tagIds']) &&
    (v['status'] === 'draft' || v['status'] === 'published') &&
    isOptionalString(v['symbol']) &&
    isOptionalString(v['publishedAt'])
  );
}

function isNamed(v: unknown): v is Category | Tag {
  return isObject(v) && isString(v['id']) && isString(v['slug']) && isString(v['name']);
}

export function isVersionedEnvelope(v: unknown): v is VersionedEnvelope {
  return isObject(v) && Number.isInteger(v['schemaVersion']);
}

export function isCurrentEnvelope(v: unknown): v is StorageEnvelope {
  return (
    isVersionedEnvelope(v) &&
    v.schemaVersion === CURRENT_SCHEMA_VERSION &&
    Array.isArray(v['documents']) && v['documents'].every(isDocument) &&
    Array.isArray(v['categories']) && v['categories'].every(isNamed) &&
    Array.isArray(v['tags']) && v['tags'].every(isNamed)
  );
}
