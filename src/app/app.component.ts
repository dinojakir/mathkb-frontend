import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/header.component';
@Component({selector:'mk-root',standalone:true,imports:[RouterOutlet,HeaderComponent],template:`<mk-header/><main class="route-shell"><router-outlet/></main>`})
export class AppComponent {}
