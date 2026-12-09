export const shelfStyles = [
  {id:'classic',name:'Classic Wood',detail:'Warm oak & soft light'},
  {id:'vintage',name:'Vintage Library',detail:'Walnut & brass'},
  {id:'garden',name:'Floral Garden',detail:'Botanical details'},
  {id:'modern',name:'Modern',detail:'Light, clean lines'},
  {id:'moonlight',name:'Moonlight',detail:'Midnight & starlight'},
  {id:'bunny',name:'Moon Bunny',detail:'A Mooniverse original'},
] as const;
export type ShelfStyle = typeof shelfStyles[number]['id'];
export interface ShelfSettings {style:ShelfStyle; shelves:number; spacing:number; bookSize:number; decorations:boolean; arrangement:'upright'|'mixed'; color:string; backgroundId?:string;}
export interface SavedShelf {id:string; name:string; settings:ShelfSettings}
export const defaultShelf:ShelfSettings={style:'modern',shelves:2,spacing:14,bookSize:116,decorations:true,arrangement:'upright',color:''};
const validStyle=(value:unknown):value is ShelfStyle=>shelfStyles.some(s=>s.id===value);
export function sanitizeShelf(value:unknown):ShelfSettings {
  const v=(value && typeof value==='object' ? value : {}) as Partial<ShelfSettings>;
  const number=(n:unknown,min:number,max:number,fallback:number)=>typeof n==='number' && Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  return {style:validStyle(v.style)?v.style:defaultShelf.style,shelves:Math.round(number(v.shelves,1,4,2)),spacing:number(v.spacing,4,28,14),bookSize:number(v.bookSize,82,150,116),decorations:typeof v.decorations==='boolean'?v.decorations:true,arrangement:v.arrangement==='mixed'?'mixed':'upright',color:typeof v.color==='string' && /^#[0-9a-f]{6}$/i.test(v.color)?v.color:'',backgroundId:typeof v.backgroundId==='string'?v.backgroundId:undefined};
}
export function loadShelf():ShelfSettings {try{return sanitizeShelf(JSON.parse(localStorage.getItem('moonquill-shelf')||'{}'));}catch{return defaultShelf;}}
export function saveShelf(value:ShelfSettings){localStorage.setItem('moonquill-shelf',JSON.stringify(value));}
export function loadShelfPresets():SavedShelf[]{try {const x=JSON.parse(localStorage.getItem('moonquill-shelf-presets')||'[]');return Array.isArray(x)?x.filter(v=>typeof v?.name==='string' && typeof v?.id==='string').map(v=>({id:v.id,name:v.name,settings:sanitizeShelf(v.settings)})):[];}catch{return [];}}
export function saveShelfPresets(value:SavedShelf[]){localStorage.setItem('moonquill-shelf-presets',JSON.stringify(value));}
