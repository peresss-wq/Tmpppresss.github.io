import {useEffect, useRef, useState} from 'react';
import ePub from 'epubjs';
import type Section from 'epubjs/types/section';
import {Search, X} from 'lucide-react';

type Result={cfi:string;excerpt:string;chapter:string};
export function BookSearch({file,onNavigate}:{file:ArrayBuffer;onNavigate:(cfi:string)=>void}){
  const [query,setQuery]=useState(''),[results,setResults]=useState<Result[]>([]),[running,setRunning]=useState(false),[status,setStatus]=useState('Search the words in this book, privately on this device.');
  const generation=useRef(0);useEffect(()=>()=>{generation.current++;},[]);
  async function search(){
    const term=query.trim();if(term.length<2){setStatus('Enter at least two characters.');return;}if(term.length>120){setStatus('Please use a shorter search.');return;}
    const job=++generation.current;setRunning(true);setResults([]);setStatus('Opening the book for search…');const book=ePub();
    try{
      await book.open(file.slice(0),'binary');await book.ready;
      const sections:Section[]=[];book.spine.each((s:Section)=>{if(s.linear)sections.push(s);});const found:Result[]=[];let capped=false;
      for(let i=0;i<sections.length;i++){
        if(job!==generation.current)return;
        setStatus(`Searching chapter ${i+1} of ${sections.length}…`);
        const section=sections[i];
        try{await section.load(book.load.bind(book));
          const chapter=book.navigation?.get(section.href)?.label?.trim()||`Section ${i+1}`;
          const doc=section.document, root=doc.body||doc.documentElement, walker=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);
          const pattern=new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu');let node:Node|null, visited=0;
          while((node=walker.nextNode())){
            if(job!==generation.current)return;
            const tag=node.parentElement?.tagName.toLowerCase();if(tag==='script'||tag==='style')continue;
            const text=node.textContent||'';pattern.lastIndex=0;let match:RegExpExecArray|null;
            while((match=pattern.exec(text))!==null){
              const offset=match.index,end=offset+match[0].length;
              const range=doc.createRange();range.setStart(node,offset);range.setEnd(node,end);
              const excerpt=(offset>60?'…':'')+text.slice(Math.max(0,offset-60),Math.min(text.length,end+60))+(end+60<text.length?'…':'');
              found.push({cfi:section.cfiFromRange(range),excerpt,chapter});
              if(found.length>=100){capped=true;break;}
            }
            if(capped)break;if(++visited%500===0)await new Promise(resolve=>setTimeout(resolve,0));
          }
        }finally{section.unload();}
        if(capped)break;await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(job!==generation.current)return;setResults(found);setStatus(found.length?`${found.length} ${found.length===1?'result':'results'}${capped?' (first 100)':''}`:'No matches found.');
    }catch{if(job===generation.current)setStatus('Could not search this book. It may contain an unsupported chapter.');}finally{book.destroy();if(job===generation.current)setRunning(false);}
  }
  function cancel(){generation.current++;setRunning(false);setStatus('Search cancelled.');}
  return <div className="book-search"><form onSubmit={e=>{e.preventDefault();void search();}}><label htmlFor="search-book">SEARCH IN THIS BOOK</label><div className="search-box"><Search size={17}/><input id="search-book" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="A word or a phrase" maxLength={120}/><button type="submit" disabled={running}>Find</button></div></form><div className="search-status" role="status">{status}{running&&<button onClick={cancel}><X size={13}/> Cancel</button>}</div><div className="search-results">{results.map((r,i)=><button key={`${r.cfi}-${i}`} onClick={()=>onNavigate(r.cfi)}><span>{r.chapter}</span><p>{r.excerpt}</p><small>GO TO PASSAGE ↗</small></button>)}</div><p className="search-footnote">Finds matching text within the same text segment. Results stay on your device.</p></div>;
}
