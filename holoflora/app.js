import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';

// All specimens and measurements are original, fictional laboratory data.
const specimens = {
  lumina: { name:'LUMINA', latin:'Lumina crystallis', description:'Kelopak bening berlapis membiaskan cahaya menjadi spektrum lembut, seolah mekar di antara air dan bintang.', family:'LUMINACEAE', structure:'BROAD / 12 PETALS', origin:'VIRTUAL BIOSPHERE', emission:'CYAN · VIOLET', id:'001', petals:[7,5], length:2.12, width:.69, curl:.31, pointed:.8, primary:'#81e6f0', secondary:'#9984ea', core:'#d0f7e6', tilt:.12 },
  noctis: { name:'NOCTIS', latin:'Noctis violacea', description:'Mekar pada spektrum gelap; kelopak rampingnya menyimpan pijar violet yang muncul dari inti bunga.', family:'NOCTACEAE', structure:'SLENDER / 14 PETALS', origin:'VIRTUAL NOCTURNE', emission:'VIOLET · INDIGO', id:'002', petals:[8,6], length:2.3, width:.39, curl:.57, pointed:1.32, primary:'#7b61d7', secondary:'#d7a4fc', core:'#bd93ff', tilt:-.12 },
  aurelia: { name:'AURELIA', latin:'Aurelia solaria', description:'Susunan mahkota berlapis memancarkan semburat keemasan, menyerupai cahaya matahari yang terperangkap di dalam kaca.', family:'SOLARIACEAE', structure:'LAYERED / 18 PETALS', origin:'VIRTUAL SOLARIUM', emission:'AMBER · GOLD', id:'003', petals:[10,8], length:1.93, width:.44, curl:.25, pointed:.9, primary:'#efbc78', secondary:'#f2deaf', core:'#ffe0a1', tilt:.08 },
  glacia: { name:'GLACIA', latin:'Glacia stellaris', description:'Kelopak berbentuk bintang dengan ujung kristalin menangkap cahaya biru es dalam formasi yang presisi.', family:'CRYSTALLACEAE', structure:'STAR / 10 PETALS', origin:'VIRTUAL CRYOSPHERE', emission:'ICE · SILVER', id:'004', petals:[6,4], length:2.35, width:.37, curl:.15, pointed:1.7, primary:'#a7ecff', secondary:'#d8eaff', core:'#e5ffff', tilt:-.04 }
};
const palettes = {cyan:['#84f1ec','#4ca7f4'],violet:['#a78bf5','#e1b4f2'],amber:['#ffc77b','#f6e4b7'],ice:['#baf2ff','#7eafff']};
const $ = id => document.getElementById(id);
const canvasHost = $('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer, camera, controls, scene, flower, particles, frame, previous=0;
let current = 'lumina', colorMode = 'spectrum', exploded = false;
let parts = [], petals = [], stemMaterials = [], coreMaterials = [];
const clock = new THREE.Clock();

const petalVertex = `
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vView; varying vec3 vPos;
  void main(){ vUv=uv; vPos=position; vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }
`;
const petalFragment = `
  uniform vec3 colorA; uniform vec3 colorB; uniform float time; uniform float opacity;
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vView; varying vec3 vPos;
  void main(){
    float fres=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),2.0);
    float shift=0.5+0.5*sin(vUv.y*9.0 + vUv.x*4.0 + fres*3.5 + time*.12);
    vec3 color=mix(colorA,colorB,shift*.8);
    float veins=pow(abs(sin((vUv.x-.5)*30.0 + vUv.y*4.0)),15.0)*.11;
    float edge=pow(abs(vUv.x-.5)*2.0,2.5);
    float sheen=pow(max(0.0,1.0-abs(vUv.x-.42)*9.0),3.0)*.22;
    color+=vec3(.23,.28,.32)*(fres*.75+edge*.38+veins+sheen);
    float tip=smoothstep(0.0,.1,vUv.y)*(1.0-smoothstep(.91,1.0,vUv.y));
    float alpha=opacity*tip*(.48+fres*.62+edge*.25);
    gl_FragColor=vec4(color,alpha);
  }
`;
function glassMaterial(a,b,opacity=.67) {
  return new THREE.ShaderMaterial({uniforms:{colorA:{value:new THREE.Color(a)},colorB:{value:new THREE.Color(b)},time:{value:0},opacity:{value:opacity}},vertexShader:petalVertex,fragmentShader:petalFragment,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
}
// Surface is grown from the center outwards; curvature, taper, and veins are procedural.
function petalGeometry(length,width,curl,pointed,phase=0) {
  const rows=36, cols=18, vertices=[], uvs=[], indices=[];
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    let half=width*Math.pow(Math.sin(Math.PI*t),pointed)*(.8+.2*t);
    for(let j=0;j<=cols;j++){
      const u=j/cols, side=(u-.5)*2;
      const x=side*half;
      const y=t*length;
      const z= .10*Math.sin(t*Math.PI)*side*side + curl*t*t + .035*Math.sin(t*13+phase)*Math.abs(side)**2;
      vertices.push(x,y,z); uvs.push(u,t);
    }
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function line(points,color,opacity=.45){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));}
function bloomPetal(spec,layer,i,count){
  const angle=i/count*Math.PI*2 + (layer ? Math.PI/count : 0);
  const scale=layer ? .70 : 1;
  const group=new THREE.Group(); group.rotation.z=-angle; group.position.set(Math.sin(angle)*.045,Math.cos(angle)*.045,layer*.10);
  const mat=glassMaterial(spec.primary,spec.secondary,layer?.7:.64);
  const mesh=new THREE.Mesh(petalGeometry(spec.length*scale,spec.width*scale,spec.curl*scale,spec.pointed,i),mat); group.add(mesh); petals.push(mat);
  // Fine central rib and glimmering edge trace accentuate the glass contours.
  const rib=[]; for(let j=0;j<=28;j++){let t=j/28;rib.push(new THREE.Vector3(0,t*spec.length*scale,spec.curl*scale*t*t+.015));}
  group.add(line(rib,spec.secondary,.35));
  for(const side of [-1,1]){
    const edge=[];for(let j=1;j<36;j++){let t=j/36;let x=side*spec.width*scale*Math.pow(Math.sin(Math.PI*t),spec.pointed)*(.8+.2*t);let z=.10*Math.sin(t*Math.PI)+spec.curl*scale*t*t+.035*Math.sin(t*13+i)+.01;edge.push(new THREE.Vector3(x,t*spec.length*scale,z));}
    group.add(line(edge,spec.primary,.32));
  }
  group.userData.base=group.position.clone();group.userData.explode=new THREE.Vector3(Math.sin(angle)*.76,Math.cos(angle)*.76,layer?.5:.16);parts.push(group);return group;
}
function addCore(spec,head){
  const glowMat=new THREE.MeshBasicMaterial({color:spec.core,transparent:true,opacity:.9});coreMaterials.push(glowMat);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.19,24,16),glowMat);head.add(core);
  for(let i=0;i<21;i++){
    const angle=i*2.39996,r=.08+.23*Math.sqrt(i/21),x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    const points=[new THREE.Vector3(x*.35,y*.35,.02),new THREE.Vector3(x,y,.20+Math.sin(i)*.04)];
    head.add(line(points,spec.core,.8));const tip=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),glowMat);tip.position.copy(points[1]);head.add(tip);
  }
  const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=128;const ctx=glowCanvas.getContext('2d');const gradient=ctx.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(255,255,255,.9)');gradient.addColorStop(.17,'rgba(188,255,247,.45)');gradient.addColorStop(1,'rgba(90,180,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const texture=new THREE.CanvasTexture(glowCanvas);const spriteMat=new THREE.SpriteMaterial({map:texture,color:spec.core,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false});coreMaterials.push(spriteMat);const sprite=new THREE.Sprite(spriteMat);sprite.scale.set(1.35,1.35,1);sprite.position.z=.35;head.add(sprite);
}
function createStem(headY){
  const stemCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,headY,0),new THREE.Vector3(-.06,-.35,-.06),new THREE.Vector3(.10,-1.25,-.12),new THREE.Vector3(-.08,-2.75,-.18)]);
  const mat=new THREE.MeshPhysicalMaterial({color:0x65c8a5,transparent:true,opacity:.52,metalness:.15,roughness:.2,side:THREE.DoubleSide,depthWrite:false,emissive:0x104a37,emissiveIntensity:.3});stemMaterials.push(mat);
  flower.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve,40,.042,8,false),mat));
  const vine=[];for(let i=0;i<=40;i++)vine.push(stemCurve.getPoint(i/40));flower.add(line(vine,0x9cebd5,.6));
  for(let i=0;i<3;i++){
    const group=new THREE.Group();const side=i===1?1:-1;group.position.set(0,-.85-i*.52,-.1);group.rotation.z=side*(.93+i*.08);group.rotation.y=side*.27;
    const leafMat=glassMaterial('#71ceb1','#8de9d9',.46);stemMaterials.push(leafMat);group.add(new THREE.Mesh(petalGeometry(1.38-i*.13,.28,.18,1.1,i),leafMat));
    const rib=[];for(let j=0;j<=20;j++){let t=j/20;rib.push(new THREE.Vector3(0,t*(1.38-i*.13),.18*t*t+.015));}group.add(line(rib,0xb6ffe5,.5));flower.add(group);
    group.userData.base=group.position.clone();group.userData.explode=new THREE.Vector3(side*.4,-.1,0);parts.push(group);
  }
}
function disposeObject(root){root.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});}
function buildFlower(){
  if(flower){scene.remove(flower);disposeObject(flower);}parts=[];petals=[];stemMaterials=[];coreMaterials=[];
  const spec=specimens[current];flower=new THREE.Group();scene.add(flower);
  const head=new THREE.Group();head.position.set(0,.78,0);head.rotation.y=spec.tilt;flower.add(head);
  spec.petals.forEach((count,layer)=>{for(let i=0;i<count;i++)head.add(bloomPetal(spec,layer,i,count));});
  addCore(spec,head);createStem(.78);applyPalette();
}
function applyPalette(){
  const spec=specimens[current], colors=colorMode==='spectrum'?[spec.primary,spec.secondary]:palettes[colorMode];
  petals.forEach(m=>{m.uniforms.colorA.value.set(colors[0]);m.uniforms.colorB.value.set(colors[1]);});
  coreMaterials.forEach(m=>m.color?.set(colorMode==='spectrum'?spec.core:colors[0]));
}
function makeParticles(){
  const n=window.innerWidth<700?100:190, positions=[];
  for(let i=0;i<n;i++)positions.push((Math.random()-.5)*10,(Math.random()-.5)*8,(Math.random()-.5)*5-1);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  particles=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x98f7e5,size:.025,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(particles);
}
function resize(){
  if(!renderer)return;const width=canvasHost.clientWidth,height=canvasHost.clientHeight;if(!width||!height)return;
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=width<480?48:40;camera.updateProjectionMatrix();
}
function animate(){
  frame=requestAnimationFrame(animate);const t=clock.getElapsedTime();
  if(flower){flower.rotation.z=reduceMotion?0:Math.sin(t*.35)*.025;flower.rotation.y=reduceMotion?0:Math.sin(t*.25)*.09;parts.forEach(part=>{const target=part.userData.base.clone().addScaledVector(part.userData.explode,exploded?1:0);part.position.lerp(target,.08);});petals.forEach(m=>m.uniforms.time.value=reduceMotion?0:t);}
  if(particles&&!reduceMotion)particles.rotation.y=t*.018;
  controls.update();renderer.render(scene,camera);
  if(t-previous>.18){previous=t;$('coordinates').textContent=`X ${camera.position.x.toFixed(2)}   Y ${camera.position.y.toFixed(2)}   Z ${camera.position.z.toFixed(2)}`;}
}
function initialize(){
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.set(0,.2,9.6);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;canvasHost.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.05,0);controls.enableDamping=true;controls.dampingFactor=.07;controls.enablePan=false;controls.minDistance=5;controls.maxDistance=15;controls.rotateSpeed=.65;controls.zoomSpeed=.75;controls.update();controls.saveState();
  scene.add(new THREE.AmbientLight(0xc8f9f4,1.4));const light=new THREE.PointLight(0xb9f5ec,24,20);light.position.set(1,3,4);scene.add(light);
  buildFlower();makeParticles();resize();window.addEventListener('resize',resize);if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvasHost);
  $('render-status').textContent='ACTIVE';animate();
}
function updateDetails(){
  const s=specimens[current];$('spec-name').textContent=s.name;$('spec-latin').textContent=s.latin;$('spec-desc').textContent=s.description;$('spec-family').textContent=s.family;$('spec-structure').textContent=s.structure;$('spec-origin').textContent=s.origin;$('spec-emission').textContent=s.emission;$('spec-archive').textContent=`HF — ${s.id}`;$('right-name').textContent=s.name;$('right-latin').textContent=s.latin.toUpperCase();$('view-label').textContent=`SPECIMEN ${s.id}`;
  document.querySelectorAll('.specimen-card').forEach(button=>{const active=button.dataset.specimen===current;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
}
document.querySelectorAll('.specimen-card').forEach(button=>button.addEventListener('click',()=>{current=button.dataset.specimen;updateDetails();if(scene)buildFlower();}));
document.querySelectorAll('.swatch').forEach(button=>button.addEventListener('click',()=>{colorMode=button.dataset.color;document.querySelectorAll('.swatch').forEach(b=>{const active=b===button;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});applyPalette();}));
$('particle-toggle').addEventListener('change',e=>{if(particles)particles.visible=e.target.checked;});
$('explode-toggle').addEventListener('change',e=>{exploded=e.target.checked;});
$('anatomy-toggle').addEventListener('change',e=>{$('anatomy').hidden=!e.target.checked;});
$('reset-view').addEventListener('click',()=>{if(controls)controls.reset();});
updateDetails();
try{initialize();}catch(error){console.error('WebGL initialization failed:',error);$('scene-error').hidden=false;$('render-status').textContent='UNAVAILABLE';}
