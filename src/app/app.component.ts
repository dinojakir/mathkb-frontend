import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/header.component';
@Component({selector:'mk-root',standalone:true,imports:[RouterOutlet,HeaderComponent],template:`<mk-header/><main class="route-shell"><router-outlet/></main><footer class="site-footer"><div class="footer-inner"><span class="brand-mark small">∑</span><span>MathKB</span><span class="footer-copy">A living library of mathematical ideas.</span><span class="footer-right">Built for curious minds <span class="blue">✦</span></span></div></footer>`})
export class AppComponent {}
