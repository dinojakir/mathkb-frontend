import { TagId } from './ids';

export interface Tag {
  id: TagId;
  slug: string;
  name: string;
}

export interface TagInput {
  name: string;
}
