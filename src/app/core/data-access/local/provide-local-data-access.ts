import { Provider } from '@angular/core';
import { CategoryRepository } from '../category.repository';
import { DocumentRepository } from '../document.repository';
import { TagRepository } from '../tag.repository';
import { LocalCategoryRepository } from './local-category.repository';
import { LocalDataStore } from './local-data-store';
import { LocalDocumentRepository } from './local-document.repository';
import { LocalTagRepository } from './local-tag.repository';

export function provideLocalDataAccess(): Provider[] {
  return [
    LocalDataStore,
    { provide: DocumentRepository, useClass: LocalDocumentRepository },
    { provide: CategoryRepository, useClass: LocalCategoryRepository },
    { provide: TagRepository, useClass: LocalTagRepository }
  ];
}
