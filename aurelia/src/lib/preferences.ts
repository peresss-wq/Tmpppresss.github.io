export const fonts = [
  {id:'serif',label:'Classic Serif',css:'Georgia, serif'},
  {id:'literary',label:'Literary',css:'Baskerville, "Palatino Linotype", serif'},
  {id:'palatino',label:'Palatino',css:'Palatino, "Palatino Linotype", serif'},
  {id:'garamond',label:'Garamond',css:'Garamond, "Times New Roman", serif'},
  {id:'georgia',label:'Georgia',css:'Georgia, serif'},
  {id:'times',label:'Times',css:'"Times New Roman", serif'},
  {id:'sans',label:'Modern Sans',css:'Arial, sans-serif'},
  {id:'humanist',label:'Humanist Sans',css:'Verdana, sans-serif'},
  {id:'mono',label:'Typewriter',css:'"Courier New", monospace'},
  {id:'custom',label:'Your uploaded font',css:'MoonquillCustom, serif'},
] as const;
export type FontId = typeof fonts[number]['id'];
export const fontFamily:Record<FontId,string> = Object.fromEntries(fonts.map(f=>[f.id,f.css])) as Record<FontId,string>;
export const readerPalettes = [
  {id:'light',label:'Ivory',background:'#faf9f6',text:'#292d29'},
  {id:'sepia',label:'Sepia',background:'#f1e9d9',text:'#3c3429'},
  {id:'sage',label:'Sage',background:'#e8eee5',text:'#344238'},
  {id:'rose',label:'Rose',background:'#f5e9e9',text:'#4e3b3e'},
  {id:'lavender',label:'Lavender',background:'#eeebf3',text:'#40384d'},
  {id:'moonlight',label:'Moonlight',background:'#242c42',text:'#f1edf7'},
  {id:'dark',label:'Ink',background:'#20231f',text:'#efeee6'},
] as const;
export type ReaderTheme = typeof readerPalettes[number]['id'] | 'custom';
export interface ReadingPrefs {
  size:number;lineHeight:number;width:number;theme:ReaderTheme;bodyFont:FontId;headingFont:FontId;weight:number;letterSpacing:number;paragraphSpacing:number;alignment:'original'|'left'|'justify';indent:number;
  flow:'paginated'|'scrolled-continuous'; customBackground:string;customText:string;imageId?:string; imageOpacity:number;imageFit:'cover'|'contain'|'repeat';imagePosition:'center'|'top'|'bottom';fontId?:string;fontName?:string;
}
export const defaults:ReadingPrefs={size:18,lineHeight:1.65,width:720,theme:'light',bodyFont:'serif',headingFont:'serif',weight:400,letterSpacing:0,paragraphSpacing:1,alignment:'original',indent:0,flow:'paginated',customBackground:'#faf9f6',customText:'#292d29',imageOpacity:0.25,imageFit:'cover',imagePosition:'center'};
export function sanitizePrefs(value:unknown):ReadingPrefs {
  try {
    const raw=(value && typeof value==='object' ? value : {}) as Record<string,unknown>;
    const num=(v:unknown,min:number,max:number,d:number)=>typeof v==='number' && Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
    const font=(v:unknown):FontId=>fonts.some(f=>f.id===v)?v as FontId:'serif';
    const color=(v:unknown,d:string)=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v)?v:d;
    const id=(v:unknown)=>typeof v==='string' && /^[a-zA-Z0-9-]{1,100}$/.test(v)?v:undefined;
    return {size:num(raw.size,14,30,18),lineHeight:num(raw.lineHeight,1.2,2.2,1.65),width:num(raw.width,440,960,720),theme:raw.theme==='custom'||readerPalettes.some(p=>p.id===raw.theme)?raw.theme as ReaderTheme:'light',bodyFont:font(raw.bodyFont),headingFont:font(raw.headingFont),weight:num(raw.weight,300,700,400),letterSpacing:num(raw.letterSpacing,-.5,3,0),paragraphSpacing:num(raw.paragraphSpacing,0,2,1),alignment:raw.alignment==='left'||raw.alignment==='justify'?raw.alignment:'original',indent:num(raw.indent,0,3,0),flow:raw.flow==='scrolled-doc'||raw.flow==='scrolled-continuous'?'scrolled-continuous':'paginated',customBackground:color(raw.customBackground,defaults.customBackground),customText:color(raw.customText,defaults.customText),imageId:id(raw.imageId),imageOpacity:num(raw.imageOpacity,0,1,.25),imageFit:raw.imageFit==='contain'||raw.imageFit==='repeat'?raw.imageFit:'cover',imagePosition:raw.imagePosition==='top'||raw.imagePosition==='bottom'?raw.imagePosition:'center',fontId:id(raw.fontId),fontName:typeof raw.fontName==='string'?raw.fontName.slice(0,80):undefined};
  } catch{return {...defaults};}
}
export function getPrefs():ReadingPrefs {try{return sanitizePrefs(JSON.parse(localStorage.getItem('aurelia-reading') || '{}'));}catch{return {...defaults};}}
export function savePrefs(p:ReadingPrefs) {localStorage.setItem('aurelia-reading',JSON.stringify(p));}
export function palette(p:ReadingPrefs){if(p.theme==='custom')return {background:p.customBackground,text:p.customText};return readerPalettes.find(t=>t.id===p.theme) || readerPalettes[0];}
