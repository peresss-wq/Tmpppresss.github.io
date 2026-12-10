/** Simulates local bundled assets with the network offline; this is not an Android/WebView test. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const flags=(process.env.MOONQUILL_CHROMIUM_FLAGS||'').split(/\s+/).filter(Boolean);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:flags});
try{
  const context=await browser.newContext({offline:true,viewport:{width:390,height:844}});
  const blocked=[];
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://localhost'){blocked.push(url.origin);return route.abort();}
    let path;try{path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));}catch{return route.abort();}
    if(path!==root&&!path.startsWith(root+sep))return route.abort();
    try{const body=await readFile(path);return route.fulfill({status:200,contentType:types[extname(path)]||'application/octet-stream',body});}catch{return route.fulfill({status:404,body:'Not found'});}
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost/');
  await page.locator('input[type=file]').first().setInputFiles(resolve('tests/fixtures/two-chapter.epub'));
  await page.getByRole('button',{name:'Read The Quiet Garden'}).click();
  await page.locator('iframe').first().waitFor();
  await page.getByRole('button',{name:'Save bookmark'}).click();
  await page.getByRole('button',{name:'Back to library'}).click();
  await page.reload();
  await page.getByLabel('Open navigation').click();
  await page.locator('nav .nav-item').filter({hasText:'Library'}).click();
  await page.getByRole('button',{name:'Read The Quiet Garden'}).click();
  await page.locator('iframe').first().waitFor();
  await page.getByRole('button',{name:'Bookmarks',exact:true}).click();
  assert.equal(await page.locator('.bookmark-row').count(),1);
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
  console.log('PASS: bundled web assets, EPUB import, reading and bookmark reload with browser network disabled (simulated asset server; not Android)');
}finally{await browser.close();}
