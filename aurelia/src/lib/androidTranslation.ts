import {Capacitor, registerPlugin} from '@capacitor/core';

export type SourceLanguage='en'|'ko';
export type ModelLanguage=SourceLanguage|'id';
interface AndroidTranslatePlugin {
  getModels():Promise<{models:string[]}>;
  download(options:{source:SourceLanguage}):Promise<void>;
  translate(options:{source:SourceLanguage;text:string}):Promise<{text:string}>;
  deleteModel(options:{language:ModelLanguage}):Promise<void>;
}
export const androidTranslator=registerPlugin<AndroidTranslatePlugin>('MoonquillTranslate');
export function hasAndroidTranslator(){return Capacitor.getPlatform()==='android'&&Capacitor.isPluginAvailable('MoonquillTranslate');}

/** A chunk holds at most 1000 code points (up to 2000 UTF-16 units); joining never splits a surrogate pair. */
export type TextChunk={text:string;joiner:string};
export function splitParagraph(text:string,limit=1000):TextChunk[]{
  if(!Number.isInteger(limit)||limit<2)throw new Error('Invalid translation chunk size.');
  const chars=Array.from(text.trim());const result:TextChunk[]=[];let pos=0,joiner='';
  while(pos<chars.length){let end=Math.min(pos+limit,chars.length);
    if(end<chars.length){let split=end;while(split>pos+Math.floor(limit/2)&&!/\s/u.test(chars[split-1]))split--;if(split>pos+Math.floor(limit/2))end=split;}
    const part=chars.slice(pos,end).join('').trim();if(part)result.push({text:part,joiner});
    joiner=end<chars.length&&(/\s/u.test(chars[end-1])||/\s/u.test(chars[end]))?' ':'';
    pos=end;while(pos<chars.length&&/\s/u.test(chars[pos]))pos++;
  }
  return result;
}

/** Collect readable text only; original EPUB DOM and CFI anchors are never modified. */
export function extractParagraphs(doc:Document):string[]{
  const root=doc.body||doc.documentElement;if(!root)throw new Error('The current section contains no readable text.');
  const walker=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);const blocks:{key:Element;text:string}[]=[];let current:Node|null;
  const blockTags='p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,div,section,article,td,th';
  while((current=walker.nextNode())){
    const parent=current.parentElement;if(!parent||parent.closest('script,style,noscript,svg,head,nav,[hidden],[aria-hidden="true"]'))continue;
    const key=parent.closest(blockTags)||root;const text=current.textContent||'';if(!text.trim()&&!blocks.length)continue;
    const previous=blocks[blocks.length-1];if(previous?.key===key)previous.text+=text;else blocks.push({key,text});
  }
  const paragraphs=blocks.map(b=>b.text.replace(/\s+/gu,' ').trim()).filter(Boolean);
  if(!paragraphs.length)throw new Error('The current section contains no readable text.');
  if(paragraphs.reduce((n,p)=>n+p.length,0)>200000)throw new Error('This section is too long for the current translation prototype (200,000 characters maximum).');
  return paragraphs;
}
export async function translateParagraphs(paragraphs:string[],source:SourceLanguage,translate:(source:SourceLanguage,text:string)=>Promise<string>,onProgress:(done:number,total:number)=>void,isCancelled:()=>boolean):Promise<string[]>{
  const sections=paragraphs.map(p=>splitParagraph(p));const total=sections.reduce((n,chunks)=>n+chunks.length,0);if(total>500)throw new Error('This section has too many text chunks to translate at once.');
  const output:string[]=[];let done=0;onProgress(0,total);
  for(const chunks of sections){let paragraph='';for(const chunk of chunks){if(isCancelled())throw new Error('Translation cancelled.');const value=await translate(source,chunk.text);if(isCancelled())throw new Error('Translation cancelled.');if(typeof value!=='string'||!value.trim())throw new Error('Translation returned an empty result.');paragraph+=chunk.joiner+value.trim();onProgress(++done,total);}output.push(paragraph);}
  return output;
}
