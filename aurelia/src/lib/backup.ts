import JSZip from 'jszip';
import {getAssets,getBookFile,getBooks,mergeRestore,type BookMark,type Highlight,type LibraryBook,type RestoreEntry} from './storage';
import {getPrefs,sanitizePrefs,type ReadingPrefs} from './preferences';
import {loadShelf,loadShelfPresets,sanitizeShelf,type ShelfSettings,type SavedShelf} from './shelf';
import {parseEpub} from './epub';
import {isSiteTheme,loadSiteTheme,siteThemeKey,type SiteTheme} from './siteThemes';
import {customThemeKey,readCustomState,validateCustomState,themeAssetIds,remapCustomAssets,type CustomThemeState} from './customThemes';

const MAX_ARCHIVE=200*1024*1024,MAX_EXPANDED=350*1024*1024,MAX_BOOKS=1000,MAX_ASSETS=1000;
const validId=(id:unknown):id is string=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(id);
const validBookId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
type BackupSettings={reader:ReadingPrefs;shelf:ShelfSettings;presets:SavedShelf[];siteTheme?:SiteTheme;customThemes?:CustomThemeState};
type AssetInfo={id:string;type:string;sha256:string};
type CoverInfo={id:string;type:string;sha256:string};
async function digest(data:ArrayBuffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');}
type Manifest={format:'moonquill-backup';version:1;createdAt:string;includesBooks:boolean;books:LibraryBook[];settings:BackupSettings;assets:AssetInfo[];covers:CoverInfo[]};
export interface PreparedBackup {manifest:Manifest;entries:RestoreEntry[];assets:{oldId:string;blob:Blob}[]}
type Notify=(message:string)=>void;
const fail=(message:string):never=>{throw new Error(message);};
function string(value:unknown,label:string,max=4000):string{if(typeof value!=='string'||value.length>max)fail(`Invalid ${label} in backup.`);return value as string;}
function optionalString(value:unknown,label:string,max=4000):string|undefined{return value===undefined?undefined:string(value,label,max);}
function number(value:unknown,label:string):number{if(typeof value!=='number'||!Number.isFinite(value)||value<0)fail(`Invalid ${label} in backup.`);return value as number;}
function location(value:unknown):string{const cfi=string(value,'reading location',4096);if(!cfi.startsWith('epubcfi(')||!cfi.endsWith(')'))fail('Invalid reading location in backup.');return cfi;}
function bookmarks(value:unknown):BookMark[]|undefined{if(value===undefined)return undefined;if(!Array.isArray(value)||value.length>10000)fail('Invalid bookmarks in backup.');return (value as unknown[]).map(v=>{const b=v as Record<string,unknown>;if(!b||typeof b!=='object'||!validId(b.id))fail('Invalid bookmark in backup.');const progress=number(b.progress,'bookmark progress');if(progress>1)fail('Invalid bookmark progress.');return {id:b.id as string,cfi:location(b.cfi),label:string(b.label,'bookmark label'),createdAt:number(b.createdAt,'bookmark date'),progress};});}
function highlights(value:unknown):Highlight[]|undefined{if(value===undefined)return undefined;if(!Array.isArray(value)||value.length>10000)fail('Invalid highlights in backup.');return (value as unknown[]).map(v=>{const h=v as Record<string,unknown>;if(!h||typeof h!=='object'||!validId(h.id))fail('Invalid highlight in backup.');return {id:h.id as string,cfi:location(h.cfi),text:string(h.text,'highlight text',2000),note:string(h.note,'note',2000),chapter:string(h.chapter,'highlight chapter'),createdAt:number(h.createdAt,'highlight date')};});}
function readBook(value:unknown):LibraryBook{
  if(!value||typeof value!=='object')return fail('Invalid book entry in backup.');const b=value as Record<string,unknown>;
  if(!validBookId(b.id))return fail('Invalid book identifier in backup.');if(typeof b.favorite!=='boolean')fail('Invalid favorite flag.');
  const progress=b.progress===undefined?undefined:number(b.progress,'progress');if(progress!==undefined&&progress>1)fail('Invalid reading progress.');
  return {id:b.id,title:string(b.title,'title'),author:string(b.author,'author'),language:string(b.language,'language'),description:string(b.description,'description',200000),addedAt:number(b.addedAt,'date'),lastOpened:b.lastOpened===undefined?undefined:number(b.lastOpened,'date'),cfi:b.cfi===undefined?undefined:location(b.cfi),progress,favorite:b.favorite as boolean,collection:optionalString(b.collection,'collection'),genre:optionalString(b.genre,'genre'),bookmarks:bookmarks(b.bookmarks),highlights:highlights(b.highlights)};
}
function settingsFrom(value:unknown):BackupSettings{
  if(!value||typeof value!=='object')return fail('Missing backup settings.');const s=value as Record<string,unknown>;
  if(!s.reader||typeof s.reader!=='object'||!s.shelf||typeof s.shelf!=='object'||!Array.isArray(s.presets)||s.presets.length>1000)fail('Invalid backup settings.');
  const presets=(s.presets as unknown[]).map(p=>{const x=p as Record<string,unknown>;if(!x||typeof x!=='object'||!validId(x.id)||!x.settings||typeof x.settings!=='object')fail('Invalid shelf preset.');return {id:x.id as string,name:string(x.name,'preset name',100),settings:sanitizeShelf(x.settings)};});
  if(s.siteTheme!==undefined&&!isSiteTheme(s.siteTheme))fail('Invalid site edition in backup.');
  return {reader:sanitizePrefs(s.reader),shelf:sanitizeShelf(s.shelf),presets,siteTheme:s.siteTheme as SiteTheme|undefined,customThemes:s.customThemes===undefined?undefined:validateCustomState(s.customThemes)};
}
function assetIds(s:BackupSettings):string[]{return [...new Set([s.reader.imageId,s.reader.fontId,s.shelf.backgroundId,...s.presets.map(p=>p.settings.backgroundId),...(s.customThemes?themeAssetIds(s.customThemes):[])].filter((x):x is string=>!!x))];}
function cleanSettings():BackupSettings{return {reader:getPrefs(),shelf:loadShelf(),presets:loadShelfPresets(),siteTheme:loadSiteTheme(),customThemes:readCustomState()};}

export async function createBackup(includeBooks:boolean,notify:Notify):Promise<Blob>{
  const books=await getBooks();if(books.length>MAX_BOOKS)fail('This library exceeds the 1,000-book backup limit.');
  const settings=cleanSettings(),storedAssets=await getAssets(),ids=assetIds(settings);if(storedAssets.length>MAX_ASSETS)fail('Too many theme assets to back up.');
  const zip=new JSZip(),entries:LibraryBook[]=[];let total=0;
  for(let i=0;i<books.length;i++){
    const {cover:_,...metadata}=books[i];const validated=readBook(metadata);entries.push(validated);
    if(includeBooks){notify(`Adding book ${i+1} of ${books.length}…`);const file=await getBookFile(validated.id);if(!file)throw new Error(`The EPUB for “${validated.title}” is missing. Try a data-only backup.`);total+=file.byteLength;if(total>MAX_ARCHIVE)fail('Books exceed the 200 MB backup limit. Try a data-only backup.');zip.file(`books/${validated.id}.epub`,file);}
  }
  const covers:CoverInfo[]=[];
  for(const book of books){if(book.cover){const data=await book.cover.arrayBuffer();total+=data.byteLength;if(data.byteLength>10*1024*1024||total>MAX_ARCHIVE)fail('Cover images exceed backup limits.');zip.file(`covers/${book.id}`,data);covers.push({id:book.id,type:book.cover.type,sha256:await digest(data)});}}
  const assetInfo:AssetInfo[]=[];
  if(ids.some(id=>!storedAssets.some(a=>a.id===id)))fail('A saved font or background is missing. Remove it from settings and try again.');
  for(const {id,blob} of storedAssets){if(!validId(id)||!(blob instanceof Blob)||!['image/png','image/jpeg','image/webp','font/otf','font/ttf'].includes(blob.type))fail('A saved theme asset is invalid or has an unsupported type.');if(blob.size>10*1024*1024)fail('A saved theme asset exceeds the 10 MB limit.');total+=blob.size;if(total>MAX_ARCHIVE)fail('Backup content exceeds the 200 MB limit.');const data=await blob.arrayBuffer();zip.file(`assets/${id}`,data);assetInfo.push({id,type:blob.type,sha256:await digest(data)});}
  const manifest:Manifest={format:'moonquill-backup',version:1,createdAt:new Date().toISOString(),includesBooks:includeBooks,books:entries,settings,assets:assetInfo,covers};
  const manifestText=JSON.stringify(manifest);if(new Blob([manifestText]).size>5*1024*1024)fail('Library metadata exceeds the 5 MB manifest limit.');zip.file('moonquill.json',manifestText);notify('Preparing your download…');const result=await zip.generateAsync({type:'blob',compression:'STORE'});if(result.size>MAX_ARCHIVE+5*1024*1024)fail('Backup archive exceeds the 205 MB import limit.');return result;
}
export async function inspectBackup(file:File,notify:Notify):Promise<PreparedBackup>{
  if(file.size>MAX_ARCHIVE+5*1024*1024)fail('Backup exceeds the 205 MB import limit.');
  notify('Checking backup archive…');let zip:JSZip;try{zip=await JSZip.loadAsync(await file.arrayBuffer());}catch{return fail('This is not a valid or intact backup archive.');}
  if(Object.values(zip.files).some(f=>!f.dir && (f.unsafeOriginalName!==f.name || f.name.startsWith('/') || f.name.includes('\\'))))fail('Backup contains an unsafe path.');
  const expanded=Object.values(zip.files).reduce((n,f)=>n+((f as unknown as {_data?:{uncompressedSize?:number}})._data?.uncompressedSize||0),0);if(expanded>MAX_EXPANDED)fail('Backup expands beyond the 350 MB safety limit.');
  try{await JSZip.loadAsync(await file.arrayBuffer(),{checkCRC32:true});}catch{return fail('Backup archive failed its integrity check.');}
  const manifestFile=zip.file('moonquill.json');if(!manifestFile)fail('This is not a Moonquill backup.');const manifestBytes=(manifestFile as unknown as {_data?:{uncompressedSize?:number}})._data;if((manifestBytes?.uncompressedSize||0)>5*1024*1024)fail('Backup manifest is too large.');
  let raw:Record<string,unknown>;try{raw=JSON.parse(await manifestFile!.async('string'));}catch{return fail('Backup manifest is invalid.');}
  if(!raw||raw.format!=='moonquill-backup'||raw.version!==1||typeof raw.includesBooks!=='boolean'||!Array.isArray(raw.books)||raw.books.length>MAX_BOOKS||!Array.isArray(raw.assets)||raw.assets.length>MAX_ASSETS||!Array.isArray(raw.covers)||raw.covers.length>MAX_BOOKS)fail('This backup version or structure is unsupported.');
  const books=(raw.books as unknown[]).map(readBook), settings=settingsFrom(raw.settings), assetsRaw=raw.assets as unknown[];
  if(new Set(books.map(b=>b.id)).size!==books.length)fail('Backup contains duplicate books.');
  const assetInfo:AssetInfo[]=assetsRaw.map(a=>{const x=a as Record<string,unknown>;if(!x||typeof x!=='object'||!validId(x.id)||!['image/png','image/jpeg','image/webp','font/otf','font/ttf'].includes(x.type as string)||!validBookId(x.sha256))fail('Invalid theme asset.');return {id:x.id as string,type:x.type as string,sha256:x.sha256 as string};});
  if(new Set(assetInfo.map(a=>a.id)).size!==assetInfo.length)fail('Backup contains duplicate assets.');
  const needed=assetIds(settings);if(needed.some(id=>!assetInfo.some(a=>a.id===id)))fail('Backup is missing a referenced theme asset.');
  const assets:{oldId:string;blob:Blob}[]=[];
  for(const a of assetInfo){const entry=zip.file(`assets/${a.id}`);if(!entry)fail('A theme asset is missing from this backup.');const data=await entry!.async('arraybuffer');if(data.byteLength>10*1024*1024||await digest(data)!==a.sha256)fail('A theme asset is too large or failed its integrity check.');assets.push({oldId:a.id,blob:new Blob([data],{type:a.type})});}
  const covers=(raw.covers as unknown[]).map(v=>{const c=v as Record<string,unknown>;if(!c||!validBookId(c.id)||!validBookId(c.sha256)||typeof c.type!=='string'||c.type.length>100||!books.some(b=>b.id===c.id))fail('Invalid cover entry.');return {id:c.id as string,type:c.type as string,sha256:c.sha256 as string};});
  if(new Set(covers.map(c=>c.id)).size!==covers.length)fail('Backup contains duplicate covers.');
  const coverBlobs=new Map<string,Blob>();for(const c of covers){const entry=zip.file(`covers/${c.id}`);if(!entry)fail('A cover is missing.');const data=await entry!.async('arraybuffer');if(data.byteLength>10*1024*1024||await digest(data)!==c.sha256)fail('A cover failed its integrity check.');coverBlobs.set(c.id,new Blob([data],{type:c.type}));}
  const entries:RestoreEntry[]=[];
  for(let i=0;i<books.length;i++){
    const metadata=books[i];notify(`Checking book ${i+1} of ${books.length}…`);
    if(raw.includesBooks){const entry=zip.file(`books/${metadata.id}.epub`);if(!entry)fail(`The EPUB for “${metadata.title}” is missing.`);const data=await entry!.async('arraybuffer');const parsed=await parseEpub(new File([data],`${metadata.id}.epub`,{type:'application/epub+zip'}));if(parsed.id!==metadata.id)fail(`The EPUB for “${metadata.title}” does not match its backup identifier.`);entries.push({metadata,file:data,cover:coverBlobs.get(metadata.id)||parsed.cover});}else entries.push({metadata,cover:coverBlobs.get(metadata.id)});
  }
  return {manifest:{format:'moonquill-backup',version:1,createdAt:string(raw.createdAt,'backup date',100),includesBooks:raw.includesBooks as boolean,books,settings,assets:assetInfo,covers},entries,assets};
}
export async function applyBackup(prepared:PreparedBackup,overwrite:boolean,restoreSettings:boolean){
  const remap=new Map<string,string>();const mappedAssets=restoreSettings?prepared.assets.map(a=>{const id=crypto.randomUUID();remap.set(a.oldId,id);return {id,blob:a.blob};}):[];
  const mapId=(id:string|undefined)=>id?remap.get(id):undefined;
  const s=prepared.manifest.settings;
  const settings:BackupSettings={siteTheme:s.siteTheme,customThemes:s.customThemes?remapCustomAssets(s.customThemes,remap):undefined,reader:{...s.reader,imageId:mapId(s.reader.imageId),fontId:mapId(s.reader.fontId)},shelf:{...s.shelf,backgroundId:mapId(s.shelf.backgroundId)},presets:s.presets.map(p=>({...p,settings:{...p.settings,backgroundId:mapId(p.settings.backgroundId)}}))};
  const counts=await mergeRestore(prepared.entries,mappedAssets,overwrite);
  let settingsSaved=true;
  if(restoreSettings){const keys=['aurelia-reading','moonquill-shelf','moonquill-shelf-presets',...(settings.siteTheme?[siteThemeKey]:[]),...(settings.customThemes?[customThemeKey]:[])];let before:(string|null)[]|undefined;try{before=keys.map(k=>localStorage.getItem(k));localStorage.setItem(keys[0],JSON.stringify(settings.reader));localStorage.setItem(keys[1],JSON.stringify(settings.shelf));localStorage.setItem(keys[2],JSON.stringify(settings.presets));if(settings.siteTheme)localStorage.setItem(siteThemeKey,settings.siteTheme);if(settings.customThemes)localStorage.setItem(customThemeKey,JSON.stringify(settings.customThemes));}catch{settingsSaved=false;try{if(before)keys.forEach((k,i)=>before![i]===null?localStorage.removeItem(k):localStorage.setItem(k,before![i]!));}catch{/* browser storage may be unavailable */}}}
  return {...counts,settingsSaved};
}
