import type JSZipArchive from 'jszip';
import {getAsset,putAssets} from './storage';
import {isSiteTheme,type SiteTheme} from './siteThemes';

export type ThemeFont='serif'|'script'|'sans'|'classic'|'custom';
export interface CustomTheme {
  id:string;name:string;base:SiteTheme;
  background:string;ink:string;muted:string;sidebar:string;card:string;accent:string;button:string;buttonInk:string;line:string;
  texture:'none'|'stars'|'paper'|'lines';textureOpacity:number;backgroundOpacity:number;decorations:boolean;motion:boolean;
  radius:number;shadow:number;spacing:number;fontScale:number;
  logoFont:ThemeFont;heroFont:ThemeFont;headingFont:ThemeFont;navFont:ThemeFont;buttonFont:ThemeFont;bookFont:ThemeFont;
  backgroundId?:string;fontId?:string;fontName?:string;
}
export interface CustomThemeState {version:1;activeId:string|null;activeSnapshot:CustomTheme|null;themes:CustomTheme[]}
export const customThemeKey='moonquill-custom-themes-v1';
const presets:Record<SiteTheme,Pick<CustomTheme,'background'|'ink'|'muted'|'sidebar'|'card'|'accent'|'button'|'buttonInk'|'line'>>={
  sanctuary:{background:'#f8f8f5',ink:'#303b2e',muted:'#667365',sidebar:'#ffffff',card:'#ffffff',accent:'#768e6d',button:'#344432',buttonInk:'#ffffff',line:'#d8e1d4'},
  'moon-bunny':{background:'#171e32',ink:'#f3eddf',muted:'#c4c4d1',sidebar:'#10172a',card:'#222b40',accent:'#e3c989',button:'#d7be81',buttonInk:'#22253a',line:'#66657a'},
  cottage:{background:'#f2eee4',ink:'#3d4b38',muted:'#65725e',sidebar:'#e8e3d7',card:'#fcf8ed',accent:'#967c8e',button:'#52654b',buttonInk:'#fff9ec',line:'#c9c1ad'},
  luxe:{background:'#ede9e2',ink:'#252d2b',muted:'#606d68',sidebar:'#e4ded3',card:'#f9f7f2',accent:'#9c8160',button:'#293531',buttonInk:'#fffaf0',line:'#c9c1b5'},
};
export function newDraft(base:SiteTheme):CustomTheme {return {id:crypto.randomUUID(),name:'My reading space',base,...presets[base],texture:'none',textureOpacity:.12,backgroundOpacity:.25,decorations:true,motion:true,radius:4,shadow:12,spacing:100,fontScale:100,logoFont:base==='moon-bunny'?'script':'serif',heroFont:'serif',headingFont:'serif',navFont:'sans',buttonFont:'sans',bookFont:'serif'};}
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(v);
const fonts:ThemeFont[]=['serif','script','sans','classic','custom'];
const colors=['background','ink','muted','sidebar','card','accent','button','buttonInk','line'] as const;
const fontFields=['logoFont','heroFont','headingFont','navFont','buttonFont','bookFont'] as const;
function invalid():never{throw new Error('Invalid or unsupported custom theme configuration.');}
export function validateTheme(value:unknown):CustomTheme {
  if(!value||typeof value!=='object'||Array.isArray(value))return invalid();const v=value as Record<string,unknown>;
  if(!validId(v.id)||typeof v.name!=='string'||!v.name.trim()||v.name.length>80||!isSiteTheme(v.base))return invalid();
  for(const key of colors)if(typeof v[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(v[key] as string))return invalid();
  if(v.heroFont===undefined)v.heroFont=v.headingFont;if(v.fontScale===undefined)v.fontScale=100;
  for(const key of fontFields)if(!fonts.includes(v[key] as ThemeFont))return invalid();
  if(!['none','stars','paper','lines'].includes(v.texture as string)||typeof v.decorations!=='boolean'||typeof v.motion!=='boolean')return invalid();
  const inRange=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
  if(!inRange(v.textureOpacity,0,.4)||!inRange(v.backgroundOpacity,0,1)||!inRange(v.radius,0,24)||!inRange(v.shadow,0,30)||!inRange(v.spacing,80,120)||!inRange(v.fontScale,85,115))return invalid();
  for(const key of ['backgroundId','fontId'])if(v[key]!==undefined&&!validId(v[key]))return invalid();
  if(v.fontName!==undefined&&(typeof v.fontName!=='string'||v.fontName.length>80))return invalid();
  if(fontFields.some(k=>v[k]==='custom')&&!v.fontId)return invalid();
  return {id:v.id,name:v.name.trim(),base:v.base,...Object.fromEntries(colors.map(k=>[k,v[k]])),texture:v.texture,textureOpacity:v.textureOpacity,backgroundOpacity:v.backgroundOpacity,decorations:v.decorations,motion:v.motion,radius:v.radius,shadow:v.shadow,spacing:v.spacing,fontScale:v.fontScale,...Object.fromEntries(fontFields.map(k=>[k,v[k]])),backgroundId:v.backgroundId,fontId:v.fontId,fontName:v.fontName} as CustomTheme;
}
export function validateCustomState(value:unknown):CustomThemeState {
  if(!value||typeof value!=='object')return invalid();const v=value as Record<string,unknown>;
  if(v.version!==1||!Array.isArray(v.themes)||v.themes.length>100)return invalid();const themes=v.themes.map(validateTheme);
  if(new Set(themes.map(t=>t.id)).size!==themes.length||(v.activeId!==null&&(!validId(v.activeId)||!themes.some(t=>t.id===v.activeId))))return invalid();
  const activeId=v.activeId as string|null;const snapshot=activeId?(v.activeSnapshot?validateTheme(v.activeSnapshot):themes.find(t=>t.id===activeId)!):null;if(snapshot&&snapshot.id!==activeId)return invalid();return {version:1,activeId,activeSnapshot:snapshot,themes};
}
export const emptyCustomState=():CustomThemeState=>({version:1,activeId:null,activeSnapshot:null,themes:[]});
export function readCustomState():CustomThemeState {const raw=localStorage.getItem(customThemeKey);return raw?validateCustomState(JSON.parse(raw)):emptyCustomState();}
export function loadCustomState():CustomThemeState {try{return readCustomState();}catch{return emptyCustomState();}}
export function saveCustomState(state:CustomThemeState){readCustomState();localStorage.setItem(customThemeKey,JSON.stringify(validateCustomState(state)));}
export const themeFontCss:Record<ThemeFont,string>={serif:'"MQ Cormorant", Georgia, serif',script:'"MQ Script", cursive',sans:'"MQ Manrope", sans-serif',classic:'Georgia, serif',custom:'"MoonquillSiteCustom", Georgia, serif'};
export function themeVars(t:CustomTheme):React.CSSProperties{return {
  '--custom-ink':t.ink,'--custom-muted':t.muted,'--custom-card':t.card,'--custom-line':t.line,'--edition-bg':t.background,'--edition-ink':t.ink,'--edition-muted':t.muted,'--edition-sidebar':t.sidebar,'--edition-card':t.card,'--edition-accent':t.accent,'--edition-button':t.button,'--edition-button-text':t.buttonInk,'--edition-line':t.line,'--edition-active':t.card,
  '--custom-radius':`${t.radius}px`,'--custom-shadow':`${t.shadow}px`,'--custom-content-padding':`${t.spacing/100*50}px`,'--custom-mobile-padding':`${t.spacing/100*25}px`,'--custom-texture-opacity':t.textureOpacity,'--custom-background-opacity':t.backgroundOpacity,
  '--custom-heading-size':`clamp(${42*t.fontScale/100}px, ${4.5*t.fontScale/100}vw, ${70*t.fontScale/100}px)`,'--custom-mobile-heading-size':`clamp(${39*t.fontScale/100}px, ${10*t.fontScale/100}vw, ${60*t.fontScale/100}px)`,'--custom-nav-size':`${13*t.fontScale/100}px`,'--custom-button-size':`${11*t.fontScale/100}px`,'--custom-preview-heading-size':`${30*t.fontScale/100}px`,'--custom-preview-mobile-heading-size':`${23*t.fontScale/100}px`,'--custom-preview-nav-size':`${10*t.fontScale/100}px`,'--custom-preview-button-size':`${8*t.fontScale/100}px`,
  '--custom-logo-font':themeFontCss[t.logoFont],'--custom-hero-font':themeFontCss[t.heroFont],'--custom-heading-font':themeFontCss[t.headingFont],'--custom-nav-font':themeFontCss[t.navFont],'--custom-button-font':themeFontCss[t.buttonFont],'--custom-book-font':themeFontCss[t.bookFont],
} as React.CSSProperties;}
export function themeAssetIds(state:CustomThemeState){return [...new Set([...state.themes,...(state.activeSnapshot?[state.activeSnapshot]:[])].flatMap(t=>[t.backgroundId,t.fontId]).filter((id):id is string=>!!id))];}
export function remapCustomAssets(state:CustomThemeState,remap:Map<string,string>):CustomThemeState{const map=(t:CustomTheme)=>({...t,backgroundId:t.backgroundId?remap.get(t.backgroundId):undefined,fontId:t.fontId?remap.get(t.fontId):undefined});return {...state,activeSnapshot:state.activeSnapshot?map(state.activeSnapshot):null,themes:state.themes.map(map)};}
async function hash(data:ArrayBuffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');}
export async function validateBackground(blob:Blob){if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||blob.size>5*1024*1024||!blob.size)throw new Error('Choose a PNG, JPEG or WebP image up to 5 MB.');const bitmap=await createImageBitmap(blob);try{if(bitmap.width*bitmap.height>24000000)throw new Error('Image exceeds 24 megapixels.');}finally{bitmap.close();}}
export async function validateFont(blob:Blob){if(blob.size>10*1024*1024||!blob.size)throw new Error('Choose a TTF or OTF font up to 10 MB.');await new FontFace('MoonquillThemeCheck',await blob.arrayBuffer()).load();}
export async function exportTheme(t:CustomTheme):Promise<Blob>{
  validateTheme(t);const {default:JSZip}=await import('jszip');const zip=new JSZip(),assets:{role:'background'|'font';type:string;sha256:string}[]=[];
  for(const [role,id] of [['background',t.backgroundId],['font',t.fontId]] as const){if(!id)continue;const blob=await getAsset(id);if(!blob)throw new Error(`The theme ${role} is missing.`);const data=await blob.arrayBuffer();if(role==='background')await validateBackground(blob);else await validateFont(blob);zip.file(role,data);assets.push({role,type:blob.type,sha256:await hash(data)});}
  zip.file('theme.json',JSON.stringify({format:'moonquill-theme',version:1,theme:t,assets}));return zip.generateAsync({type:'blob',compression:'STORE'});
}
export async function importTheme(file:File):Promise<CustomTheme>{
  if(file.size>16*1024*1024)throw new Error('Theme file exceeds the 16 MB limit.');const {default:JSZip}=await import('jszip');let zip:JSZipArchive;try{zip=await JSZip.loadAsync(await file.arrayBuffer());}catch{throw new Error('Invalid theme archive.');}
  if(Object.values(zip.files).some(f=>!f.dir&&(f.name!==f.unsafeOriginalName||!['theme.json','background','font'].includes(f.name))))throw new Error('Theme archive contains an unexpected path.');
  const size=Object.values(zip.files).reduce((n,f)=>n+((f as unknown as {_data?:{uncompressedSize?:number}})._data?.uncompressedSize||0),0);if(size>16*1024*1024)throw new Error('Theme archive expands beyond 16 MB.');
  try{await JSZip.loadAsync(await file.arrayBuffer(),{checkCRC32:true});}catch{throw new Error('Theme archive failed its checksum.');}
  const entry=zip.file('theme.json');if(!entry||((entry as unknown as {_data?:{uncompressedSize?:number}})._data?.uncompressedSize||0)>65536)throw new Error('Missing or oversized theme configuration.');
  let data:Record<string,unknown>;try{data=JSON.parse(await entry.async('string'));}catch{throw new Error('Invalid theme configuration.');}
  if(!data||data.format!=='moonquill-theme'||data.version!==1||!Array.isArray(data.assets)||data.assets.length>2)throw new Error('Unsupported theme file.');
  const theme=validateTheme(data.theme),references={background:theme.backgroundId,font:theme.fontId},uploads:{id:string;blob:Blob}[]=[];
  for(const role of ['background','font'] as const){const items=data.assets.filter((x:unknown)=>!!x&&typeof x==='object'&&(x as Record<string,unknown>).role===role);if(items.length!==(references[role]?1:0))throw new Error(`Missing or duplicate ${role} asset.`);if(!items.length)continue;const item=items[0] as Record<string,unknown>;if(typeof item.type!=='string'||typeof item.sha256!=='string'||!/^[a-f0-9]{64}$/.test(item.sha256))throw new Error('Invalid theme asset metadata.');const f=zip.file(role);if(!f)throw new Error(`Missing ${role} asset.`);const bytes=await f.async('arraybuffer');if(await hash(bytes)!==item.sha256)throw new Error(`Theme ${role} failed its integrity check.`);const blob=new Blob([bytes],{type:item.type});if(role==='background')await validateBackground(blob);else {if(item.type!=='font/otf'&&item.type!=='font/ttf')throw new Error('Unsupported font type.');await validateFont(blob);}const id=crypto.randomUUID();uploads.push({id,blob});if(role==='background')theme.backgroundId=id;else theme.fontId=id;}
  if(data.assets.some((x:unknown)=>!x||typeof x!=='object'||!['background','font'].includes((x as Record<string,unknown>).role as string)))throw new Error('Unexpected theme asset.');
  theme.id=crypto.randomUUID();await putAssets(uploads);return validateTheme(theme);
}
