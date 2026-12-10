import {useEffect,useRef,useState} from 'react';
import ePub from 'epubjs';
import {Languages,X} from 'lucide-react';
import badge from '../assets/google-translate-attribution.png';
import {androidTranslator,extractParagraphs,translateParagraphs,type ModelLanguage,type SourceLanguage} from '../lib/androidTranslation';

type Props={file:ArrayBuffer;href:string;chapter:string;onClose:()=>void};
const languageNames:Record<ModelLanguage,string>={en:'Inggris',ko:'Korea',id:'Indonesia'};

/** Temporary, read-only translation view. It never rewrites the EPUB or its location anchors. */
export function ChapterTranslation({file,href,chapter,onClose}:Props){
  const [source,setSource]=useState<SourceLanguage>('en');
  const [models,setModels]=useState<ModelLanguage[]>([]),[checking,setChecking]=useState(true);
  const [operation,setOperation]=useState<'download'|'translate'|'delete'|null>(null);
  const [message,setMessage]=useState(''),[progress,setProgress]=useState(''),[result,setResult]=useState<string[]|null>(null);
  const alive=useRef(false),generation=useRef(0),dialog=useRef<HTMLDivElement>(null);
  const available=models.includes(source)&&models.includes('id');
  useEffect(()=>{alive.current=true;dialog.current?.focus();void refreshModels();return()=>{alive.current=false;generation.current++;};},[]);
  async function refreshModels(){
    try{const data=await androidTranslator.getModels();if(alive.current){setModels(data.models.filter((m):m is ModelLanguage=>m==='en'||m==='ko'||m==='id'));setChecking(false);}}
    catch{if(alive.current){setChecking(false);setMessage('Tidak bisa memeriksa model bahasa. Pastikan layanan penerjemahan tersedia, lalu coba lagi.');}}
  }
  async function download(){
    if(operation)return;
    if(!window.confirm(`Unduh model untuk ${languageNames[source]} → Indonesia jika belum tersedia? Setiap model sekitar 30 MB; ukuran dapat berbeda. Unduhan memerlukan Wi-Fi dan dapat berlanjut setelah layar ini ditutup.`))return;
    setMessage('Menunggu unduhan model melalui Wi-Fi… Ini bisa memerlukan beberapa menit.');setOperation('download');
    try{await androidTranslator.download({source});if(alive.current){setMessage('Model berhasil disiapkan.');await refreshModels();}}
    catch{if(alive.current)setMessage('Model tidak berhasil diunduh. Periksa Wi-Fi dan ruang penyimpanan, lalu coba lagi.');}
    finally{if(alive.current)setOperation(null);}
  }
  async function removeModel(language:ModelLanguage){
    if(operation||!window.confirm(`Hapus model ${languageNames[language]}? Bacaan yang memerlukan model ini tidak dapat diterjemahkan sampai diunduh lagi.`))return;
    setOperation('delete');setMessage('Menghapus model…');
    try{await androidTranslator.deleteModel({language});if(alive.current){setMessage(`Model ${languageNames[language]} dihapus.`);await refreshModels();}}
    catch{if(alive.current)setMessage('Model tidak berhasil dihapus. Coba lagi.');}
    finally{if(alive.current)setOperation(null);}
  }
  function cancel(){generation.current++;setOperation(null);setProgress('');setMessage('Terjemahan dibatalkan. Potongan yang sedang diproses mungkin baru berhenti setelah selesai.');}
  async function translate(){
    if(operation||!available||!href)return;const job=++generation.current;setOperation('translate');setMessage('');setResult(null);setProgress('Menyiapkan teks bab…');
    const ebook=ePub();let section:ReturnType<typeof ebook.spine.get>|undefined;let opening:Promise<unknown>|undefined;
    try{
      opening=ebook.open(file.slice(0),'binary').then(()=>ebook.ready);await opening;if(job!==generation.current)return;
      section=ebook.spine.get(href);if(!section)throw new Error('Bab saat ini tidak ditemukan.');
      await section.load(ebook.load.bind(ebook));if(job!==generation.current)return;
      const paragraphs=extractParagraphs(section.document);section.unload();section=undefined;
      const output=await translateParagraphs(paragraphs,source,async(language,text)=>(await androidTranslator.translate({source:language,text})).text,
        (done,total)=>{if(alive.current&&job===generation.current)setProgress(`Menerjemahkan ${done} dari ${total} bagian…`);},()=>!alive.current||job!==generation.current);
      if(alive.current&&job===generation.current){setResult(output);setProgress('');setMessage('Terjemahan sementara selesai.');}
    }catch(error){if(alive.current&&job===generation.current){setProgress('');setMessage(error instanceof Error?error.message:'Terjemahan gagal.');}}
    finally{if(section)section.unload();if(opening)opening.then(()=>ebook.destroy(),()=>ebook.destroy());else ebook.destroy();if(alive.current&&job===generation.current)setOperation(null);}
  }
  function changeSource(next:SourceLanguage){setSource(next);setResult(null);setMessage('');setProgress('');}
  function onDialogKey(event:React.KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){event.stopPropagation();onClose();return;}
    if(event.key!=='Tab')return;
    const focusable=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),a[href],summary')];if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];if(event.shiftKey&&(document.activeElement===first||document.activeElement===event.currentTarget)){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
  return <div className="translation-overlay" role="dialog" aria-modal="true" aria-labelledby="translation-title" tabIndex={-1} ref={dialog} onKeyDown={onDialogKey}>
    <header className="translation-header"><div><small>MOONQUILL · ANDROID PROTOTYPE</small><h2 id="translation-title"><Languages size={20}/> Terjemahan bab</h2></div><button onClick={onClose} aria-label="Tutup terjemahan"><X size={20}/></button></header>
    <div className="translation-content">
      <p className="translation-intro">Baca teks bab ini dalam bahasa Indonesia. Hasil mesin bisa keliru dan mungkin butuh waktu untuk bab panjang.</p>
      <label htmlFor="translation-source">BAHASA ASLI BUKU</label><select id="translation-source" value={source} disabled={!!operation} onChange={e=>changeSource(e.target.value as SourceLanguage)}><option value="en">Inggris → Indonesia</option><option value="ko">Korea → Indonesia</option></select>
      {source==='ko'&&<p className="translation-help">Korea → Indonesia diproses melalui bahasa Inggris; kualitasnya bisa bervariasi.</p>}
      <div className="translation-models"><strong>Model bahasa di perangkat</strong><p>{checking?'Memeriksa…':available?`Model ${languageNames[source]} dan Indonesia tersedia.`:'Model yang diperlukan belum tersedia.'}</p>
        <div className="translation-model-list">{(['en','ko','id'] as const).map(code=><div key={code}><span>{languageNames[code]}: {checking?'…':code==='en'?'bawaan':models.includes(code)?'tersimpan':'belum diunduh'}</span>{code!=='en'&&models.includes(code)&&<button type="button" onClick={()=>void removeModel(code)} disabled={!!operation} aria-label={`Hapus model ${languageNames[code]}`}>Hapus</button>}</div>)}</div>
        <button className="translation-secondary" onClick={()=>void download()} disabled={checking||!!operation||available}>Unduh model lewat Wi-Fi</button>
        <small>Unduhan pertama perlu internet dan ruang penyimpanan (sekitar 30 MB per model, dapat berbeda). Setelah model siap, proses terjemahan berjalan di perangkat.</small>
      </div>
      <div className="translation-action"><span>Bab: {chapter||'Bagian saat ini'}</span><button className="translation-primary" onClick={()=>void translate()} disabled={!available||checking||!!operation||!href}>Translate with Google</button>{operation==='translate'&&<button className="translation-secondary" onClick={cancel}>Batalkan</button>}</div>
      <p className="translation-status" role="status">{progress||message}</p>
      {result&&<section className="translation-result" aria-label="Hasil terjemahan"><div className="translation-attribution"><a href="https://translate.google.com/" target="_blank" rel="noopener noreferrer" aria-label="Google Translate"><img src={badge} alt="Translated by Google"/></a><small>Terjemahan mesin · hasil sementara</small></div>{result.map((paragraph,index)=><p key={index}>{paragraph}</p>)}<p className="translation-end">✦ Akhir bagian EPUB ✦</p></section>}
      <details className="translation-legal"><summary>Keterangan Google Translate</summary><p>THIS SERVICE MAY CONTAIN TRANSLATIONS POWERED BY GOOGLE. GOOGLE DISCLAIMS ALL WARRANTIES RELATED TO THE TRANSLATIONS, EXPRESS OR IMPLIED, INCLUDING ANY WARRANTIES OF ACCURACY, RELIABILITY, AND ANY IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.</p></details>
      <p className="translation-help">Prototipe: terjemahan dibuka per bagian EPUB sebagai teks sederhana dan belum mengikuti pergantian halaman otomatis. Tutup layar ini untuk kembali ke teks asli. Bookmark dan highlight tetap mengacu pada teks asli; hasil sementara tidak disimpan.</p>
    </div>
  </div>;
}
