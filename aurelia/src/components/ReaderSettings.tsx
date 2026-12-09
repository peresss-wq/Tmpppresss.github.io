import {useRef, useState} from 'react';
import {ImagePlus, Type, X, RotateCcw} from 'lucide-react';
import {defaults, fonts, palette, readerPalettes, type FontId, type ReadingPrefs} from '../lib/preferences';
import {putAsset} from '../lib/storage';

type Props={prefs:ReadingPrefs; onChange:(value:ReadingPrefs)=>void};
export function ReaderSettings({prefs,onChange}:Props){
  const [section,setSection]=useState<'appearance'|'type'|'layout'>('appearance');
  const [message,setMessage]=useState(''); const [busy,setBusy]=useState(false);
  const fontFile=useRef<HTMLInputElement>(null), imageFile=useRef<HTMLInputElement>(null);
  function update<K extends keyof ReadingPrefs>(key:K,value:ReadingPrefs[K]){onChange({...prefs,[key]:value});}
  async function uploadImage(file?:File){
    if(!file)return;
    try {
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024) throw new Error('Use a PNG, JPEG or WebP image under 5 MB.');
      setBusy(true);const bitmap=await createImageBitmap(file);const pixels=bitmap.width*bitmap.height;bitmap.close();if(pixels>24000000)throw new Error('Image dimensions are too large (maximum 24 megapixels).');
      const id=crypto.randomUUID();await putAsset(id,file);onChange({...prefs,imageId:id});setMessage('Background saved on this device.');
    } catch(e){setMessage(e instanceof Error?e.message:'Could not save image.');} finally{setBusy(false);if(imageFile.current)imageFile.current.value='';}
  }
  async function uploadFont(file?:File){
    if(!file)return;
    try {
      if(!/\.(ttf|otf)$/i.test(file.name)||file.size>10*1024*1024)throw new Error('Use a TTF or OTF font under 10 MB.');
      setBusy(true);const data=await file.arrayBuffer();await new FontFace('MoonquillCheck',data).load();
      const id=crypto.randomUUID();await putAsset(id,new Blob([data],{type:'font/otf'}));onChange({...prefs,fontId:id,fontName:file.name.slice(0,80),bodyFont:'custom'});setMessage('Font saved on this device.');
    } catch(e){setMessage(e instanceof Error?`Could not use font: ${e.message}`:'Could not use this font.');} finally{setBusy(false);if(fontFile.current)fontFile.current.value='';}
  }
  const selectFont=(id:FontId)=>{if(id!=='custom')return true;return !!prefs.fontId;};
  const pickFont=(key:'bodyFont'|'headingFont',value:FontId)=>{if(selectFont(value))update(key,value);};
  return <div className="reading-studio">
    <div className="reading-studio-tabs" role="tablist" aria-label="Reading customization">
      {([['appearance','Appearance'],['type','Typography'],['layout','Layout']] as const).map(([id,label])=><button role="tab" aria-selected={section===id} key={id} onClick={()=>setSection(id)}>{label}</button>)}
    </div>
    {section==='appearance'&&<div className="studio-section"><div className="studio-section-title"><span>01 / THE ATMOSPHERE</span><h3>Set the mood.</h3><p>A softer place for every story.</p></div><p className="control-caption">PAGE PALETTE</p><div className="reader-palettes">{readerPalettes.map(theme=><button key={theme.id} onClick={()=>update('theme',theme.id)} className={`palette-choice ${prefs.theme===theme.id?'selected':''}`} aria-label={`${theme.label} reading mode`} aria-pressed={prefs.theme===theme.id}><i style={{background:theme.background,color:theme.text}}>Aa</i><span>{theme.label}</span></button>)}</div>
      <div className="custom-color-block"><div><strong>Custom colors</strong><small>Choose your own paper and ink.</small></div><label>Paper<input type="color" value={prefs.customBackground} onChange={e=>onChange({...prefs,theme:'custom',customBackground:e.target.value})}/></label><label>Ink<input type="color" value={prefs.customText} onChange={e=>onChange({...prefs,theme:'custom',customText:e.target.value})}/></label></div>
      <p className="control-caption">YOUR READING BACKDROP</p><input ref={imageFile} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>uploadImage(e.target.files?.[0])}/><button className="studio-upload" onClick={()=>imageFile.current?.click()} disabled={busy}><ImagePlus size={17}/><span><strong>{prefs.imageId?'Replace background image':'Upload an image'}</strong><small>PNG, JPG or WebP · up to 5 MB</small></span><span>↗</span></button>
      {prefs.imageId&&<div className="asset-options"><label>Image strength <span>{Math.round(prefs.imageOpacity*100)}%</span><input type="range" min="0" max="1" step="0.05" value={prefs.imageOpacity} onChange={e=>update('imageOpacity',+e.target.value)}/></label><div className="two-selects"><label>Image fit<select value={prefs.imageFit} onChange={e=>update('imageFit',e.target.value as ReadingPrefs['imageFit'])}><option value="cover">Cover</option><option value="contain">Contain</option><option value="repeat">Tile</option></select></label><label>Position<select value={prefs.imagePosition} onChange={e=>update('imagePosition',e.target.value as ReadingPrefs['imagePosition'])}><option value="top">Top</option><option value="center">Center</option><option value="bottom">Bottom</option></select></label></div><button className="small-action" onClick={()=>update('imageId',undefined)}><X size={13}/> Remove image</button></div>}
      <div className="mini-preview" style={{background:palette(prefs).background,color:palette(prefs).text}}><span>YOUR READING SPACE</span><strong>A moment between pages.</strong><small>Changes apply to your book as you make them.</small></div>
    </div>}
    {section==='type'&&<div className="studio-section"><div className="studio-section-title"><span>02 / THE WORDS</span><h3>Make it readable.</h3><p>Fine-tune the words on your page.</p></div>
      <label>Body font<select value={prefs.bodyFont} onChange={e=>pickFont('bodyFont',e.target.value as FontId)}>{fonts.map(f=><option key={f.id} value={f.id} disabled={f.id==='custom'&&!prefs.fontId}>{f.id==='custom'&&prefs.fontName?prefs.fontName:f.label}</option>)}</select></label><label>Heading font<select value={prefs.headingFont} onChange={e=>pickFont('headingFont',e.target.value as FontId)}>{fonts.map(f=><option key={f.id} value={f.id} disabled={f.id==='custom'&&!prefs.fontId}>{f.id==='custom'&&prefs.fontName?prefs.fontName:f.label}</option>)}</select></label>
      <input ref={fontFile} type="file" hidden accept=".ttf,.otf,font/ttf,font/otf" onChange={e=>uploadFont(e.target.files?.[0])}/><button className="studio-upload" onClick={()=>fontFile.current?.click()} disabled={busy}><Type size={17}/><span><strong>{prefs.fontId?'Replace custom font':'Upload a font'}</strong><small>TTF or OTF · up to 10 MB</small></span><span>↗</span></button>{prefs.fontId&&<button className="small-action" onClick={()=>onChange({...prefs,fontId:undefined,fontName:undefined,bodyFont:prefs.bodyFont==='custom'?'serif':prefs.bodyFont,headingFont:prefs.headingFont==='custom'?'serif':prefs.headingFont})}><X size={13}/> Remove custom font</button>}
      <label>Font size <span>{prefs.size}px</span><input type="range" min="14" max="30" value={prefs.size} onChange={e=>update('size',+e.target.value)}/></label><label>Font weight <span>{prefs.weight}</span><input type="range" min="300" max="700" step="100" value={prefs.weight} onChange={e=>update('weight',+e.target.value)}/></label><label>Line spacing <span>{prefs.lineHeight.toFixed(1)}</span><input type="range" min="1.2" max="2.2" step="0.1" value={prefs.lineHeight} onChange={e=>update('lineHeight',+e.target.value)}/></label><label>Letter spacing <span>{prefs.letterSpacing}px</span><input type="range" min="-0.5" max="3" step="0.1" value={prefs.letterSpacing} onChange={e=>update('letterSpacing',+e.target.value)}/></label><label>Paragraph spacing <span>{prefs.paragraphSpacing}em</span><input type="range" min="0" max="2" step="0.1" value={prefs.paragraphSpacing} onChange={e=>update('paragraphSpacing',+e.target.value)}/></label><label>First-line indent <span>{prefs.indent}em</span><input type="range" min="0" max="3" step="0.1" value={prefs.indent} onChange={e=>update('indent',+e.target.value)}/></label><label>Text alignment<select value={prefs.alignment} onChange={e=>update('alignment',e.target.value as ReadingPrefs['alignment'])}><option value="original">Book default</option><option value="left">Left</option><option value="justify">Justified</option></select></label>
    </div>}
    {section==='layout'&&<div className="studio-section"><div className="studio-section-title"><span>03 / THE SPACE</span><h3>Read your way.</h3><p>Choose how you move through your story.</p></div><p className="control-caption">READING MODE</p><div className="reading-mode"><button className={prefs.flow==='paginated'?'selected':''} onClick={()=>update('flow','paginated')} aria-pressed={prefs.flow==='paginated'}><strong>Pages</strong><small>Turn one page at a time</small></button><button className={prefs.flow==='scrolled-continuous'?'selected':''} onClick={()=>update('flow','scrolled-continuous')} aria-pressed={prefs.flow==='scrolled-continuous'}><strong>Scroll</strong><small>Flow across chapters</small></button></div><label>Reading width <span>{prefs.width}px</span><input type="range" min="440" max="960" step="40" value={prefs.width} onChange={e=>update('width',+e.target.value)}/></label><p className="studio-hint">Scroll naturally into the next chapter. The arrows move one screen at a time. Your position stays saved when you switch modes.</p><button className="studio-reset" onClick={()=>onChange({...defaults})}><RotateCcw size={14}/> Reset reading settings</button></div>}
    {message&&<p role="status" className="studio-message">{message}</p>}
  </div>;
}
