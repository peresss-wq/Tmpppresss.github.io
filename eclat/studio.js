// ÉCLAT interface: only expose controls supported by the underlying 3D assets.
const $ = id => document.getElementById(id);
const tabs = {
  face: ['01 / SCULPT','Face','Subtle refinements, entirely yours.'],
  hair: ['02 / THE HAIR EDIT','Hair','Choose a real 3D hairstyle and make it your own.'],
  wardrobe: ['03 / THE WARDROBE','Wardrobe','Mix fitted 3D garments with ten curated looks.'],
  body: ['04 / FORM','Body','Adjust proportions with the model’s morph targets.'],
  studio: ['05 / THE SET','Photo','Frame your character in a different light.']
};
const looks = [
  {id:'atelier',name:'The Atelier',desc:'Dress · shoes',items:['dress','shoes']},
  {id:'off-duty',name:'Off Duty',desc:'T-shirt · jeans',items:['tshirt','jeans','shoes']},
  {id:'city',name:'City Lines',desc:'Shirt · jeans',items:['shirt','jeans','shoes']},
  {id:'weekend',name:'Weekend',desc:'Hoodie · jeans',items:['hoodie','jeans','shoes']},
  {id:'tailored',name:'Tailored',desc:'Jacket · jeans',items:['shirt','jeans','jacket','shoes']},
  {id:'layered',name:'The Layered Edit',desc:'T-shirt · jacket',items:['tshirt','jeans','jacket','shoes']},
  {id:'soft',name:'Soft Structure',desc:'Shirt · skirt',items:['shirt','skirt','shoes']},
  {id:'longline',name:'Longline',desc:'Trench · jeans',items:['tshirt','jeans','trenchcoat','boots']},
  {id:'summer',name:'Summer Ease',desc:'T-shirt · shorts',items:['tshirt','shorts','shoes']},
  {id:'modern',name:'Modern Classic',desc:'Jacket · skirt',items:['tshirt','skirt','jacket','boots']}
];
const hairs = [
  {id:'long01',name:'Long',desc:'Flowing lengths'}, {id:'bob02',name:'Classic Bob',desc:'Short silhouette'},
  {id:'bob01',name:'Long Bob',desc:'Soft mid-length'}, {id:'ponytail01',name:'Ponytail',desc:'Swept back'},
  {id:'braid01',name:'Braid',desc:'Woven length'}, {id:'short02',name:'Short',desc:'Cropped style'},
  {id:'short04',name:'Sleek Short',desc:'Smooth finish'}, {id:'afro01',name:'Afro',desc:'Natural volume'}
];
const skinColors=['#eac3ac','#d5a487','#c28d70','#a56b51','#80503e','#5a372f'];
const hairColors=['#211b1b','#49342a','#765039','#a77c51','#d1b38b','#7f3f32'];
const eyeColors=['#443025','#775334','#69826b','#6a8296','#8c938d'];
const fabricColors=['#d5c0ad','#eee8df','#292c34','#645e5d','#74414b','#67756f','#4d6080'];
let tab='face', selectedLook='atelier', selectedHair='long01', busy=false;
const ready = () => window.__ready === true;
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800);}
function currentValue(id, fallback=0){return window.__values?.()[id] ?? fallback;}
function group(title,hint=''){const el=document.createElement('div');el.className='control-group';el.innerHTML=`<div class="control-title">${title}<span>+</span></div>${hint?`<p class="control-hint">${hint}</p>`:''}`;return el;}
function slider(parent,id,label){const wrap=document.createElement('div'),lab=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input');lab.className='slider-label';lab.textContent=label;out.textContent=Number(currentValue(id)).toFixed(2);lab.append(out);input.className='slider';input.type='range';input.min='-1';input.max='1';input.step='.01';input.value=currentValue(id);input.disabled=!ready();input.addEventListener('input',()=>{out.textContent=Number(input.value).toFixed(2);window.__set(id,Number(input.value));});lab.appendChild(input); // keep label association, position slider after label
  lab.removeChild(input);wrap.append(lab,input);parent.append(wrap);}
function colors(parent,id,values){const row=document.createElement('div');row.className='color-row';const current=String(currentValue(id,values[0])).toLowerCase();values.forEach(color=>{const b=document.createElement('button');b.type='button';b.className='color-choice'+(current===color?' active':'');b.setAttribute('aria-label',`${id} ${color}`);b.setAttribute('aria-pressed',String(current===color));const dot=document.createElement('span');dot.style.background=color;b.append(dot);b.disabled=!ready();b.onclick=()=>{window.__set(id,color);row.querySelectorAll('button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});};row.append(b)});parent.append(row);}
function select(parent,label,choices,onChange,initial){const l=document.createElement('label');l.className='slider-label';l.textContent=label;const sel=document.createElement('select');sel.className='control-select';for(const [value,text] of choices)sel.add(new Option(text,value));if(initial!==undefined)sel.value=initial;sel.disabled=!ready();sel.addEventListener('change',()=>onChange(sel.value));parent.append(l,sel);return sel;}
function wideButton(parent,label,fn){const b=document.createElement('button');b.type='button';b.className='wide-button';b.textContent=label;b.disabled=!ready();b.onclick=fn;parent.append(b);}
function renderControls(){
  const root=$('controls');root.replaceChildren();const spec=tabs[tab];$('editor-kicker').textContent=spec[0];$('editor-title').innerHTML=`${spec[1]} <i>${tab==='studio'?'studio':'studio'}</i>`;$('editor-subtitle').textContent=spec[2];
  if(tab==='face'){
    let g=group('Complexion','A skin tint on the model’s textured material.');colors(g,'skin',skinColors);root.append(g);
    g=group('Facial features','The controls below adjust actual face morph targets.');for(const [id,label] of [['jawWidth','Jaw width'],['cheekbones','Cheekbones'],['chin','Chin shape'],['forehead','Forehead height'],['eyeSize','Eye size'],['eyeSpacing','Eye spacing'],['noseWidth','Nose width'],['noseLength','Nose length'],['noseHeight','Nose height'],['lips','Lip volume'],['mouthWidth','Mouth width']])slider(g,id,label);root.append(g);
    g=group('Eyes');colors(g,'eyeColor',eyeColors);root.append(g);
    g=document.createElement('p');g.className='notice';g.textContent='Makeup textures, individual lash styling and additional facial assets are not yet available in this prototype.';root.append(g);
  } else if(tab==='hair'){
    let g=group('Hair colour');colors(g,'hairColor',hairColors);root.append(g);
    g=group('Root colour','Adjust the root tint and how strongly it blends.');colors(g,'hairRootColor',hairColors);const l=document.createElement('label');l.className='slider-label';l.textContent='Root intensity';const input=document.createElement('input');input.className='slider';input.type='range';input.min=0;input.max=1;input.step=.01;input.value=currentValue('hairRootMix',0);input.disabled=!ready();input.oninput=()=>window.__set('hairRootMix',Number(input.value));g.append(l,input);root.append(g);
    g=document.createElement('p');g.className='notice';g.textContent='Each style is a separate 3D mesh. Unsupported length and strand controls are intentionally omitted.';root.append(g);
  } else if(tab==='wardrobe'){
    let g=group('Fabric colour','Applies to the primary colour of garments currently worn.');const row=document.createElement('div');row.className='color-row';fabricColors.forEach(color=>{const b=document.createElement('button');b.type='button';b.className='color-choice';b.setAttribute('aria-label',`Fabric ${color}`);const dot=document.createElement('span');dot.style.background=color;b.append(dot);b.disabled=!ready();b.onclick=async()=>{const state=window.__clothingState();for(const id of state.outfit.filter(x=>!['bra','panties','briefs'].includes(x)))await window.__set('clothColor',{id,primary:color});row.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));};row.append(b)});g.append(row);root.append(g);
    g=group('Garment layers','Select separate fitted 3D items. Incompatible layers are replaced automatically.');
    select(g,'Top',[['','Choose item'],['tshirt','T-shirt'],['shirt','Shirt'],['hoodie','Hoodie']],v=>{if(v)window.__set('wear',v)});
    select(g,'Bottom',[['','Choose item'],['jeans','Jeans'],['skirt','Skirt'],['shorts','Shorts']],v=>{if(v)window.__set('wear',v)});
    select(g,'Outerwear',[['','Choose item'],['jacket','Jacket'],['trenchcoat','Trench coat'],['remove','Remove outerwear']],v=>{if(v)window.__set(v==='remove'?'takeOff':'wear',v==='remove'?'outerwear':v)});
    select(g,'Footwear',[['','Choose item'],['shoes','Shoes'],['boots','Boots']],v=>{if(v)window.__set('wear',v)});root.append(g);
    g=document.createElement('p');g.className='notice';g.textContent='Jewelry, handbags, additional fabrics and couture gowns require new fitted 3D assets; they are not included yet.';root.append(g);
  } else if(tab==='body'){
    let g=group('Proportions','Subtle changes retain the model’s underlying rig and fitted clothing.');for(const [id,label] of [['height','Height'],['weight','Body shape'],['muscle','Muscle'],['proportions','Proportions']])slider(g,id,label);root.append(g);
    g=document.createElement('p');g.className='notice';g.textContent='Independent shoulder, waist, hip and limb sliders need additional morph assets and are not included.';root.append(g);
  } else {
    let g=group('Lighting');select(g,'Studio lighting',[['soft','Soft studio'],['warm','Warm editorial'],['cool','Cool silver']],v=>window.__studioLight(v),'soft');root.append(g);
    g=group('Performance','Lower quality reduces render resolution and disables shadows.');select(g,'Graphics',[['low','Low'],['medium','Medium'],['high','High']],v=>window.__quality(v),window.__quality?.()||'medium');root.append(g);
    g=group('Save your look','Stored in this browser on this device.');wideButton(g,'SAVE LOOK',saveLook);const load=document.createElement('button');load.type='button';load.className='wide-button';load.style.marginTop='8px';load.textContent='LOAD SAVED LOOK';load.disabled=!ready();load.onclick=loadLook;g.append(load);root.append(g);
    g=group('Photo');wideButton(g,'EXPORT SCREENSHOT',screenshot);root.append(g);
    g=document.createElement('p');g.className='notice';g.textContent='The character has a subtle rigged idle animation. Additional authored poses, facial expressions, makeup and accessories are not yet available.';root.append(g);
  }
}
function card(item,index,selected,handler){const b=document.createElement('button');b.type='button';b.className='item-card'+(selected?' active':'');b.setAttribute('aria-pressed',String(selected));b.disabled=!ready();b.innerHTML=`<span class="item-index">${String(index+1).padStart(2,'0')}</span><span class="item-symbol">${tab==='hair'?'∿':'✳'}</span><b></b><small></small>`;b.querySelector('b').textContent=item.name;b.querySelector('small').textContent=item.desc;b.onclick=handler;return b;}
function renderCatalog(){
  const root=$('catalog-items');root.replaceChildren();let items=[];
  if(tab==='hair'){items=hairs;$('catalog-kicker').textContent='THE HAIR EDIT';$('catalog-title').innerHTML='Find your <i>signature.</i>';items.forEach((item,i)=>root.append(card(item,i,selectedHair===item.id,async()=>{if(busy)return;busy=true;try{await window.__set('hair',item.id);selectedHair=item.id;renderCatalog();}finally{busy=false;}})));}
  else if(tab==='wardrobe'){items=looks;$('catalog-kicker').textContent='THE CURATED WARDROBE';$('catalog-title').innerHTML='Discover your <i>look.</i>';items.forEach((item,i)=>root.append(card(item,i,selectedLook===item.id,async()=>{if(busy)return;busy=true;try{await window.__set('outfit',item.items);selectedLook=item.id;renderCatalog();}finally{busy=false;}})));}
  else {items=tab==='studio'?[{name:'Full body',desc:'Front view',view:'front'},{name:'Portrait',desc:'Face close-up',view:'face'},{name:'Profile',desc:'Side view',view:'side'},{name:'Back',desc:'Back view',view:'back'}]:tab==='body'?[{name:'Full body',desc:'See proportions',view:'front'},{name:'Profile',desc:'See silhouette',view:'side'}]:[{name:'Portrait',desc:'Face close-up',view:'face'},{name:'Three-quarter',desc:'Angled view',view:'face34'},{name:'Full body',desc:'Full look',view:'front'}];$('catalog-kicker').textContent='VIEWPOINTS';$('catalog-title').innerHTML='See every <i>detail.</i>';items.forEach((item,i)=>root.append(card(item,i,false,()=>setView(item.view))));}
  $('catalog-count').textContent=`01 — ${String(items.length).padStart(2,'0')}`;
}
function setTab(next){tab=next;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));renderControls();renderCatalog();}
let viewAnimation;
function setView(name){
  if(!ready())return;
  cancelAnimationFrame(viewAnimation);
  const cam=window.__camera, controls=window.__controls;
  const from=cam.position.clone(), targetFrom=controls.target.clone();
  if(!window.__view(name))return;
  const to=cam.position.clone(), targetTo=controls.target.clone();
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===name));
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  cam.position.copy(from); controls.target.copy(targetFrom);
  const begin=performance.now();
  function move(now){const t=Math.min(1,(now-begin)/480), ease=t*t*(3-2*t);cam.position.lerpVectors(from,to,ease);controls.target.lerpVectors(targetFrom,targetTo,ease);controls.update();if(t<1)viewAnimation=requestAnimationFrame(move);}
  viewAnimation=requestAnimationFrame(move);
}
function saveLook(){if(!ready())return toast('The character is still loading.');try{const v=window.__values();localStorage.setItem('eclat.look.v1',JSON.stringify({settings:window.__exportSettings(),hairRootColor:v.hairRootColor,hairRootMix:v.hairRootMix}));toast('Look saved on this device.');}catch{toast('Could not save in this browser.');}}
async function loadLook(){if(!ready())return;try{const raw=localStorage.getItem('eclat.look.v1');if(!raw)return toast('No saved look on this device yet.');const saved=JSON.parse(raw);await window.__loadSettings(saved.settings || saved);if(saved.hairRootColor)window.__set('hairRootColor',saved.hairRootColor);if(saved.hairRootMix!=null)window.__set('hairRootMix',saved.hairRootMix);selectedHair=window.__values().hair;selectedLook='';renderControls();renderCatalog();toast('Saved look restored.');}catch{toast('Could not load the saved look.');}}
function screenshot(){if(!ready())return;try{const a=document.createElement('a');a.href=window.__renderer.domElement.toDataURL('image/png');a.download='eclat-studio.png';a.click();toast('Screenshot saved.');}catch{toast('Screenshot export is unavailable.');}}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('save-look').addEventListener('click',saveLook);
window.addEventListener('eclat-ready',()=>{setTab(tab);toast('Your character is ready.');});
setTab(tab);
