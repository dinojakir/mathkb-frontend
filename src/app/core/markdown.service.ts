import { Injectable } from '@angular/core';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
@Injectable({providedIn:'root'})
export class MarkdownService {
  async render(source:string): Promise<string> {
    const math:string[]=[];
    const protectedSource=source.replace(/\$\$([\s\S]+?)\$\$/g,(_,formula:string)=>{math.push(katex.renderToString(formula,{displayMode:true,throwOnError:false,strict:'ignore'}));return `@@MATH${math.length-1}@@`;})
      .replace(/\\\(([\s\S]+?)\\\)/g,(_,formula:string)=>{math.push(katex.renderToString(formula,{displayMode:false,throwOnError:false,strict:'ignore'}));return `@@MATH${math.length-1}@@`;});
    const html=await marked.parse(protectedSource,{async:true,gfm:true,breaks:false});
    const withMath=html.replace(/@@MATH(\d+)@@/g,(_,index:string)=>math[Number(index)]??'');
    const safe=DOMPurify.sanitize(withMath,{USE_PROFILES:{html:true}});
    return safe.replace(/<h2>([\s\S]*?)<\/h2>/g,(_,heading:string)=>{const label=heading.replace(/<[^>]*>/g,'').trim();const id=label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return `<h2 id="${id}">${heading}</h2>`;});
  }
}
