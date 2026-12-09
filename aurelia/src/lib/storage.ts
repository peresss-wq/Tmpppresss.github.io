export interface BookMark {id:string; cfi:string; label:string; createdAt:number; progress:number}
export interface Highlight {id:string; cfi:string; text:string; note:string; chapter:string; createdAt:number}
export interface LibraryBook {
  id: string; title: string; author: string; language: string; description: string;
  cover?: Blob; addedAt: number; lastOpened?: number; cfi?: string; progress?: number; favorite: boolean; bookmarks?: BookMark[]; highlights?: Highlight[]; collection?: string; genre?: string;
}
export interface ImportedBook extends LibraryBook { file: ArrayBuffer }
export interface ReadingBook extends LibraryBook { file: ArrayBuffer }
// Metadata and EPUB bytes live separately, so turning a page does not rewrite a potentially huge book.
const request = indexedDB.open('aurelia-library', 3);
request.onupgradeneeded = (event) => {
  const database = request.result;
  if (!database.objectStoreNames.contains('books')) database.createObjectStore('books', {keyPath:'id'});
  const files = database.objectStoreNames.contains('files') ? request.transaction!.objectStore('files') : database.createObjectStore('files');
  if (!database.objectStoreNames.contains('assets')) database.createObjectStore('assets');
  if (event.oldVersion === 1) {
    const cursor = request.transaction!.objectStore('books').openCursor();
    cursor.onsuccess = () => { const c = cursor.result; if (!c) return; const {file, ...meta} = c.value; if(file) {files.put(file,meta.id); c.update(meta);} c.continue(); };
  }
};
const db = new Promise<IDBDatabase>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('Database upgrade is blocked by another tab.'));
});
export async function getBooks(): Promise<LibraryBook[]> {
  const database = await db;
  return new Promise((resolve, reject) => {const req=database.transaction('books').objectStore('books').getAll(); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);});
}
export async function getBookFile(id: string): Promise<ArrayBuffer | undefined> {
  const database = await db;
  return new Promise((resolve, reject) => {const req=database.transaction('files').objectStore('files').get(id); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);});
}
export async function putBook(book: ImportedBook): Promise<void> {
  const database = await db; const {file, ...metadata}=book;
  return new Promise((resolve, reject) => {const tx=database.transaction(['books','files'],'readwrite');tx.objectStore('books').put(metadata);tx.objectStore('files').put(file,book.id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}
export async function updateBook(id: string, patch: Partial<LibraryBook>): Promise<LibraryBook | undefined> {
  const database = await db;
  return new Promise((resolve, reject) => {
    const tx = database.transaction('books', 'readwrite'); const store = tx.objectStore('books'); let updated: LibraryBook | undefined;
    const req = store.get(id); req.onsuccess = () => { if (req.result) { updated = {...req.result,...patch,id}; store.put(updated); } };
    tx.oncomplete = () => resolve(updated); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
export async function deleteBook(id: string): Promise<void> {
  const database = await db;
  return new Promise((resolve, reject) => {const tx=database.transaction(['books','files'],'readwrite');tx.objectStore('books').delete(id);tx.objectStore('files').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}

export async function putAsset(id: string, blob: Blob): Promise<void> {
  const database=await db;
  return new Promise((resolve,reject)=>{const tx=database.transaction('assets','readwrite');tx.objectStore('assets').put(blob,id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}
export async function getAsset(id: string): Promise<Blob | undefined> {
  const database=await db;
  return new Promise((resolve,reject)=>{const req=database.transaction('assets').objectStore('assets').get(id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}


export async function getAssets():Promise<{id:string;blob:Blob}[]> {
  const database=await db;
  return new Promise((resolve,reject)=>{const tx=database.transaction('assets');const store=tx.objectStore('assets');const keys=store.getAllKeys(),values=store.getAll();tx.oncomplete=()=>resolve(keys.result.map((id,i)=>({id:String(id),blob:values.result[i] as Blob})));tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}


export interface RestoreEntry {metadata:LibraryBook;file?:ArrayBuffer;cover?:Blob}
/** One transaction merges everything: an aborted write (e.g. quota) leaves the library unchanged. */
export async function mergeRestore(entries:RestoreEntry[],assets:{id:string;blob:Blob}[],overwrite:boolean):Promise<{added:number;updated:number;skipped:number}>{
  const database=await db;
  return new Promise((resolve,reject)=>{
    const tx=database.transaction(['books','files','assets'],'readwrite');const books=tx.objectStore('books'),files=tx.objectStore('files'),assetStore=tx.objectStore('assets');
    const counts={added:0,updated:0,skipped:0};
    for(const asset of assets)assetStore.put(asset.blob,asset.id);
    for(const entry of entries){const req=books.get(entry.metadata.id);req.onsuccess=()=>{
      const existing=req.result as LibraryBook|undefined;
      if(existing){
        if(overwrite){books.put({...entry.metadata,cover:entry.cover||existing.cover});counts.updated++;}else counts.skipped++;
        if(entry.file){const fileReq=files.getKey(entry.metadata.id);fileReq.onsuccess=()=>{if(fileReq.result===undefined)files.put(entry.file,entry.metadata.id);};}
      }else if(entry.file){books.put({...entry.metadata,cover:entry.cover});files.put(entry.file,entry.metadata.id);counts.added++;}else counts.skipped++;
    };}
    tx.oncomplete=()=>resolve(counts);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Restore was aborted; no library changes were saved.'));
  });
}

export async function putAssets(assets:{id:string;blob:Blob}[]):Promise<void>{
  const database=await db;
  return new Promise((resolve,reject)=>{const tx=database.transaction('assets','readwrite');for(const asset of assets)tx.objectStore('assets').put(asset.blob,asset.id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}
