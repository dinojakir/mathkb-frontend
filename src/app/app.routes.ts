import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { BrowseComponent } from './features/browse/browse.component';
import { ArticleComponent } from './features/article/article.component';
import { AdminLoginComponent } from './features/admin/admin-login.component';
import { AdminEditorComponent } from './features/admin/admin-editor.component';
import { adminGuard } from './core/auth.guard';
export const routes: Routes = [
 {path:'',component:HomeComponent,title:'MathKB — Mathematics, clearly explained'},
 {path:'browse',component:BrowseComponent,title:'Browse documents · MathKB'},
 {path:'categories/:slug',component:BrowseComponent,title:'Category · MathKB'},
 {path:'tags/:slug',component:BrowseComponent,title:'Tag · MathKB'},
 {path:'article/:slug',component:ArticleComponent,title:'Article · MathKB'},
 {path:'admin/login',component:AdminLoginComponent,title:'Administrator sign in · MathKB'},
 {path:'admin/documents/new',component:AdminEditorComponent,canActivate:[adminGuard],title:'New document · MathKB'},
 {path:'admin/documents/:id/edit',component:AdminEditorComponent,canActivate:[adminGuard],title:'Edit document · MathKB'},
 {path:'**',redirectTo:''}
];
