import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const MODELS={
 earth:{label:"طبقات الأرض",file:"earth.glb",cam:[-2.6,2.0,-3.2],parts:{
  "القشرة الأرضية":"الطبقة الصخرية الصلبة الخارجية التي نعيش فوقها.",
  "الوشاح":"طبقة تقع تحت القشرة. جزؤه العلوي الصلب مع القشرة يكوّن الغلاف الصخري.",
  "اللب الخارجي":"طبقة سائلة تحيط باللب الداخلي.",
  "اللب الداخلي":"كرة صلبة في مركز الأرض."}},
 quake:{label:"الزلزال",file:"quake.glb",cam:[-2.4,2.6,4.6],parts:{
  "بؤرة الزلزال":"نقطة داخل الأرض ينشأ منها الزلزال وتنطلق منها الموجات الزلزالية.",
  "المركز السطحي":"نقطة على سطح الأرض فوق البؤرة مباشرة.",
  "الصدع":"كسر في القشرة الأرضية تتحرك عنده الصخور."}},
 volcano:{label:"البركان",file:"volcano.glb",cam:[-4.2,2.8,3.6],parts:{
  "فوهة البركان":"الفتحة العلوية التي تخرج منها المواد البركانية.",
  "فتحة البركان":"القناة التي تصعد فيها الماجما نحو السطح.",
  "خزان الماجما":"مكان تحت الأرض تتجمع فيه الماجما."}}
};
const root=document.getElementById("viewer");
root.innerHTML='<div class="row" id="vsw" style="margin-bottom:8px"></div><div style="position:relative"><canvas id="vc" style="width:100%;height:340px;border-radius:12px;background:#0C1A2C;touch-action:none;display:block" aria-label="عارض ثلاثي الأبعاد: اسحب للتدوير واضغط جزءًا لمعرفة اسمه"></canvas></div><div class="card" id="vinfo" aria-live="polite"><b>اسحب للتدوير، واستعمل عجلة الفأرة أو إصبعين للتكبير، واضغط جزءًا من النموذج.</b></div><div class="row" id="vparts"></div>';
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:document.getElementById("vc"),antialias:true})}catch(e){document.getElementById("vc").replaceWith(Object.assign(document.createElement("p"),{className:"fb no",textContent:"المتصفح لا يدعم العرض ثلاثي الأبعاد هنا. استعمل الأزرار أدناه."}))}
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0C1A2C);
scene.add(new THREE.HemisphereLight(0xffffff,0x445566,1.7));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(3,4,5);scene.add(dl);
const cam=new THREE.PerspectiveCamera(40,2,.1,100);
let ctl;if(renderer){ctl=new OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.minDistance=2;ctl.maxDistance=12}
const cache={};let cur=null,cfg=null,picked=null;
const info=document.getElementById("vinfo");
function size(){if(!renderer)return;const c=renderer.domElement,w=c.clientWidth,h=c.clientHeight;if(c.width!==w||c.height!==h){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}}
function hi(g,on){if(!g)return;g.traverse(o=>{if(o.isMesh&&o.material){if(on){o.userData.e=o.material.emissive.clone();o.userData.i=o.material.emissiveIntensity;o.material.emissive.set(0x2FB8B0);o.material.emissiveIntensity=.8}else if(o.userData.e){o.material.emissive.copy(o.userData.e);o.material.emissiveIntensity=o.userData.i}}})}
function select(name,g){hi(picked,false);picked=g||null;hi(picked,true);info.innerHTML="<b>"+name+"</b><p style='margin:.2em 0 0'>"+cfg.parts[name]+"</p>"}
function find(name){let r=null;cur.traverse(o=>{if(o.name===name&&!r)r=o});return r}
async function show(key){
  cfg=MODELS[key];if(cur){scene.remove(cur)}picked=null;
  if(!cache[key])cache[key]=await new GLTFLoader().loadAsync("../assets/models/"+cfg.file);
  cur=cache[key].scene;scene.add(cur);
  if(renderer){cam.position.set(...cfg.cam);ctl.target.set(0,key==="volcano"?.6:0,0);ctl.update()}
  document.querySelectorAll("#vsw .btn").forEach(b=>b.classList.toggle("alt",b.dataset.k!==key));
  const pb=document.getElementById("vparts");pb.innerHTML="";
  Object.keys(cfg.parts).forEach(n=>{const b=document.createElement("button");b.type="button";b.className="btn alt";b.textContent=n;b.onclick=()=>select(n,find(n));pb.appendChild(b)});
  info.innerHTML="<b>اضغط جزءًا من النموذج لمعرفة اسمه ووظيفته.</b>"
}
Object.keys(MODELS).forEach((k,i)=>{const b=document.createElement("button");b.type="button";b.className="btn";b.dataset.k=k;b.textContent=MODELS[k].label;b.onclick=()=>show(k);document.getElementById("vsw").appendChild(b)});
if(renderer){
  const ray=new THREE.Raycaster(),v=new THREE.Vector2();let d0=null;
  renderer.domElement.addEventListener("pointerdown",e=>{d0=[e.clientX,e.clientY]});
  renderer.domElement.addEventListener("pointerup",e=>{
    if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>6)return;
    const r=renderer.domElement.getBoundingClientRect();v.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(v,cam);const hit=ray.intersectObject(cur,true)[0];if(!hit)return;
    let o=hit.object;while(o&&!(o.name in cfg.parts))o=o.parent;if(o)select(o.name,o)
  });
  (function loop(){requestAnimationFrame(loop);size();ctl.update();renderer.render(scene,cam)})()
}
window.__viewerReady=show("earth");
