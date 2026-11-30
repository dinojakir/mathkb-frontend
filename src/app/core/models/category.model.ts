import { CategoryId } from './ids';

export interface Category {
  id: CategoryId;
  slug: string;
  name: string;
  description?: string;
  symbol?: string;
}
