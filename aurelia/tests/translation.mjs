/** Exercises UI and chunking with an explicit fake native bridge. No real ML Kit inference occurs. */
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const server=spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'--host','0.0.0.0','--port','5198','--strictPort'],{stdio:['ignore','pipe','pipe']});let browser;
try{
  await new Promise((ok,fail)=>{let output='';const timer=setTimeout(()=>fail(new Error('Vite did not start.')),30000);function log(data){output+=data;if(output.includes('Local:')){clearTimeout(timer);ok();}}server.stdout.on('data',log);server.stderr.on('data',log);server.once('exit',code=>{clearTimeout(timer);fail(new Error(`Vite exited ${code}: ${output}`));});});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:(process.env.MOONQUILL_CHROMIUM_FLAGS||'').split(/\s+/).filter(Boolean)});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.addInitScript(()=>{
    window.__fakeCalls=[];window.__fakeModels=['en'];window.__fakeDelay=0;window.__fakeFail=false;
    window.CapacitorCustomPlatform={name:'android'};
    window.Capacitor={PluginHeaders:[{name:'MoonquillTranslate',methods:['getModels','download','translate','deleteModel'].map(name=>({name,rtype:'promise'}))}],nativePromise:async(name,method,args={})=>{
      window.__fakeCalls.push({name,method,args});
      if(method==='getModels')return {models:[...window.__fakeModels]};
      if(method==='download'){if(window.__fakeFail)throw Error('synthetic download failure');window.__fakeModels=[...new Set([...window.__fakeModels,args.source,'id'])];return;}
      if(method==='deleteModel'){window.__fakeModels=window.__fakeModels.filter(code=>code!==args.language);return;}
      if(method==='translate'){if(window.__fakeDelay)await new Promise(resolve=>setTimeout(resolve,window.__fakeDelay));if(window.__fakeFail)throw Error('synthetic translation failure');return {text:`[FAKE ${args.source}] ${args.text}`};}
      throw Error('unexpected call');
    }};
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://localhost:5198/');
  // Unit-like checks run in the actual browser DOM; fake translators are isolated to this test.
  const checks=await page.evaluate(async()=>{const m=await import('/src/lib/androidTranslation.ts');const input='🌙'.repeat(2501);const chunks=m.splitParagraph(input,1000);const dom=new DOMParser().parseFromString('<body><h1>Title</h1><p>Hello <em>there</em>.</p><script>secret()</script><p hidden>hidden</p><p>안녕하세요 친구</p></body>','text/html');const paragraphs=m.extractParagraphs(dom);let n=0;let cancelled=false;try{await m.translateParagraphs(['one','two'],'en',async(_s,t)=>{n++;return t;},()=>{},()=>n===1);}catch(e){cancelled=e.message==='Translation cancelled.';}return{chunks,paragraphs,cancelled};});
  assert.equal(checks.chunks.map(c=>c.text).join(''),'🌙'.repeat(2501));assert(checks.chunks.every(c=>c.text.length<=2000));assert.deepEqual(checks.paragraphs,['Title','Hello there.','안녕하세요 친구']);assert(checks.cancelled);
  await page.locator('input[type=file]').first().setInputFiles(resolve('tests/fixtures/two-chapter.epub'));await page.getByRole('button',{name:'Read The Quiet Garden'}).click();await page.locator('iframe').first().waitFor();
  await page.setViewportSize({width:320,height:780});
  await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,null,{timeout:5000});
  const header=await page.evaluate(()=>{const b=document.querySelector('.reader-heading').getBoundingClientRect(),a=document.querySelector('.reader-actions').getBoundingClientRect();return {headingRight:b.right,actionsLeft:a.left,actionsRight:a.right,width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('*')].map(e=>({class:e.className,left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right)})).filter(e=>e.right>innerWidth+1||e.left < -1)};});
  assert(header.actionsRight<=header.width+1&&header.scroll<=header.width&&header.headingRight<=header.actionsLeft+1,JSON.stringify(header));
  await page.getByRole('button',{name:'Save bookmark'}).click();await page.getByRole('button',{name:'Translate current chapter'}).click();
  const panel=page.getByRole('dialog',{name:'Terjemahan bab'});await panel.getByText(/Model yang diperlukan belum tersedia/).waitFor();
  assert.equal(await panel.getByRole('button',{name:'Translate with Google'}).isEnabled(),false);
  page.once('dialog',d=>d.dismiss());await panel.getByRole('button',{name:'Unduh model lewat Wi-Fi'}).click();assert.equal(await page.evaluate(()=>window.__fakeCalls.filter(c=>c.method==='download').length),0);
  page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'Unduh model lewat Wi-Fi'}).click();await panel.getByText('Model berhasil disiapkan.').waitFor();
  await panel.getByRole('button',{name:'Translate with Google'}).click();await panel.getByText('Terjemahan sementara selesai.').waitFor();assert((await panel.locator('.translation-result').innerText()).includes('[FAKE en]'));assert(await panel.getByAltText('Translated by Google').isVisible());
  await panel.getByLabel('BAHASA ASLI BUKU').selectOption('ko');assert.equal(await panel.locator('.translation-result').count(),0);assert.equal(await panel.getByRole('button',{name:'Translate with Google'}).isEnabled(),false);
  page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'Unduh model lewat Wi-Fi'}).click();await panel.getByText('Model berhasil disiapkan.').waitFor();await panel.getByRole('button',{name:'Translate with Google'}).click();await panel.getByText('Terjemahan sementara selesai.').waitFor();assert((await panel.locator('.translation-result').innerText()).includes('[FAKE ko]'));
  page.once('dialog',d=>d.accept());await panel.getByRole('button',{name:'Hapus model Korea'}).click();await panel.getByText('Model Korea dihapus.').waitFor();assert.equal(await panel.getByRole('button',{name:'Translate with Google'}).isEnabled(),false);
  await panel.getByLabel('BAHASA ASLI BUKU').selectOption('en');await page.evaluate(()=>window.__fakeFail=true);await panel.getByRole('button',{name:'Translate with Google'}).click();await panel.getByText('synthetic translation failure').waitFor();assert.equal(await panel.locator('.translation-result').count(),0);
  await page.evaluate(()=>{window.__fakeFail=false;window.__fakeDelay=800});await panel.getByRole('button',{name:'Translate with Google'}).click();await panel.getByRole('button',{name:'Batalkan'}).click();await panel.getByText(/Terjemahan dibatalkan/).waitFor();await page.waitForTimeout(1000);assert.equal(await panel.locator('.translation-result').count(),0);
  await panel.getByRole('button',{name:'Tutup terjemahan'}).click();await page.getByRole('button',{name:'Bookmarks',exact:true}).click();assert.equal(await page.locator('.bookmark-row').count(),1);assert.deepEqual(errors,[]);
  const calls=await page.evaluate(()=>window.__fakeCalls);assert(calls.filter(c=>c.method==='translate').every(c=>c.args.text.length<=2000));assert(calls.some(c=>c.method==='translate'&&c.args.source==='ko'));
  console.log('PASS: mocked Android bridge only — extraction/chunking, consent, EN/KO UI, attribution, model deletion and original bookmark');
}finally{if(browser)await browser.close();server.kill('SIGTERM');}
