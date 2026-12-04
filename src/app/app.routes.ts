import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { BrowseComponent } from './features/browse/browse.component';
import { BranchComponent, branchTitle } from './features/branch/branch.component';
import { ArticleComponent } from './features/article/article.component';
import { AdminLoginComponent } from './features/admin/admin-login.component';
import { AdminEditorComponent } from './features/admin/admin-editor.component';
import { adminGuard } from './core/auth';
export const routes: Routes = [
 {path:'',component:HomeComponent,title:'MathKB — Mathematics explained'},
 {path:'browse',component:BrowseComponent,title:'Documents · MathKB'},
 {path:'categories/:slug',component:BranchComponent,title:branchTitle},
 {path:'tags/:slug',component:BrowseComponent,title:'Tag · MathKB'},
 {path:'article/:slug',component:ArticleComponent,title:'Document · MathKB'},
 {path:'admin/login',component:AdminLoginComponent,title:'Administrator sign in · MathKB'},
 {path:'admin/documents/new',component:AdminEditorComponent,canActivate:[adminGuard],title:'New document · MathKB'},
 {path:'admin/documents/:id/edit',component:AdminEditorComponent,canActivate:[adminGuard],title:'Edit document · MathKB'},
 {path:'**',redirectTo:''}
];
