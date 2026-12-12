const $=id=>document.getElementById(id),canvas=$('map'),status=$('fallback');
let source,THREE;
try {const [response,engine]=await Promise.all([fetch('./city-calendar.json'),import('./city-three.module.js')]);if(!response.ok)throw Error('calendar');source=await response.json();THREE=engine;}catch{status.hidden=false;status.textContent='The city could not load. The public calendar and source data are linked below.'}
if(source){setup(source,THREE)}
function setup({days:data},T){
 const active=data.filter(([,n])=>n),dateText=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
 $('active').textContent=active.length;$('days').textContent=data.length;$('total').textContent=data.reduce((s,[,n])=>s+n,0);
 $('coverage').textContent='Public GitHub snapshot: '+dateText(data[0][0])+' through '+dateText(data.at(-1)[0])+'.';
 const select=$('dates');active.slice().reverse().forEach(([d,n])=>select.add(new Option(dateText(d)+' · '+n,d)));
 let current=null;const groups=new Map();
 for(const [date,n] of active)groups.set(date,Array.from({length:n},(_,k)=>({date,n,k})));
 function inspect(b){current=b;select.value=b?.date||'';$('picked').textContent=b?dateText(b.date)+' · Building '+(b.k+1):'Select a building';$('metadata').textContent=b?('Building '+(b.k+1)+' of '+b.n+' reported on this date. This building stands for one count, not a specific commit or repository.'):'GitHub supplies daily totals, not the identity of every contribution.';$('prev').disabled=!b||b.k===0;$('next').disabled=!b||b.k===b.n-1;}
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch{
  status.hidden=false;status.textContent='3D is unavailable in this browser. Select a date to inspect the counts without WebGL.';
  select.onchange=()=>inspect(groups.get(select.value)?.[0]);$('prev').onclick=()=>inspect(groups.get(current.date)[current.k-1]);$('next').onclick=()=>inspect(groups.get(current.date)[current.k+1]);return;
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),world=new T.Group();scene.add(world);const camera=new T.OrthographicCamera(-10,10,10,-10,.1,3600);
 const amb=new T.HemisphereLight(0xc8ecff,0x457185,2.0),lamp=new T.DirectionalLight(0xffdfb4,3);lamp.position.set(-14,24,12);scene.add(amb,lamp);
 const geometry=new T.BoxGeometry(1,1,1), material=(c,e=0)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:.5,roughness:.71});
 const groundMat=material(0x153b51,0x08121c),plotMat=material(0x305262,0x0e1e27),activeMat=material(0x507b79,0x112627),roadMat=material(0x6e888b,0x253c49);
 const palette=[[0x45afad,0x9dffe9],[0xf49b65,0xffd713],[0x9393e4,0xe4d7ff],[0xa9c67c,0xfad4b2]];
 const walls=palette.map(([c,e])=>material(c,e)),windows=palette.map(([,e])=>new T.MeshBasicMaterial({color:e,toneMapped:false}));
 const edge=new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color:0xffffae}));edge.visible=false;scene.add(edge);
 let pickables=[],mode='district',day=false,theta=.58,elev=.78,scale=20,target=new T.Vector3(),rect,cityIndex=new Map(data.map(([d],i)=>[d,i])),firstWeekday=new Date(data[0][0]+'T00:00:00Z').getUTCDay();
 const pos=(type,d)=>{const i=cityIndex.get(d)+firstWeekday; if(type==='year')return [Math.floor(i/7)*16,(i%7)*16]; const j=active.findIndex(([a])=>a===d),cols=Math.ceil(Math.sqrt(active.length));return [(j%cols)*19,Math.floor(j/cols)*19]};
 function cube(x,y,z,w,h,l,mat){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(w,h,l);world.add(m);return m;}
 function drawWorld(){
  world.clear();pickables=[];const records=mode==='year'?data:active;
  const coords=records.map(([d])=>pos(mode,d)),xs=coords.map(x=>x[0]),zs=coords.map(x=>x[1]);
  const l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...zs),b=Math.max(...zs),x=(l+r)/2,z=(a+b)/2;
  cube(x,-.68,z,r-l+18,.9,b-a+18,groundMat);cube(x,-1.27,z,r-l+18.7,.22,b-a+18.7,roadMat);
  records.forEach(([d,n],j)=>{
   const [px,pz]=coords[j];cube(px,-.15,pz,14.6,.34,14.6,n?activeMat:plotMat);
   if(n){const side=Math.ceil(Math.sqrt(n)),spacing=12.9/side;
    groups.get(d).forEach(b=>{
     const k=b.k,xx=px+((k%side)-(side-1)/2)*spacing,zz=pz+(Math.floor(k/side)-(side-1)/2)*spacing,sz=Math.min(2.5,spacing*.74);
     const height=2.1+((k*13+cityIndex.get(d)*3)%17)*.28;const c=(k+cityIndex.get(d))%palette.length;
     const mesh=cube(xx,height/2+.05,zz,sz,height,sz,walls[c]);mesh.userData.building=b;pickables.push(mesh);
     cube(xx,height+.12,zz,sz*.82,.18,sz*.82,windows[c]);
     for(let y=.67;y<height-.25;y+=.70){cube(xx,y,zz+sz/2+.006,sz*.54,.13,.022,windows[c]);cube(xx+sz/2+.006,y,zz,.022,.13,sz*.54,windows[c]);}
    });
   }
  });
  return {x,z,w:r-l+18,h:b-a+18};
 }
 let bounds=drawWorld();
 function render(){
  const size=canvas.getBoundingClientRect();if(!size.width||!size.height)return;rect=size;
  renderer.setSize(size.width,size.height,false);const ar=size.width/size.height;
  camera.left=-scale*ar;camera.right=scale*ar;camera.top=scale;camera.bottom=-scale;camera.updateProjectionMatrix();
  const radius=1220,h=Math.cos(elev)*radius;camera.position.copy(target).add(new T.Vector3(Math.sin(theta)*h,Math.sin(elev)*radius,Math.cos(theta)*h));camera.lookAt(target);
  const m=current&&pickables.find(m=>m.userData.building===current);edge.visible=!!m;if(m){edge.position.copy(m.position);edge.scale.copy(m.scale).multiplyScalar(1.016);}
  renderer.render(scene,camera);
 }
 function fit(){const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);target.set(bounds.x,0,bounds.z);theta=.50;elev=.83;scale=mode==='year'?Math.max(bounds.w/(Math.max(.55,ratio)*1.8),bounds.w*.21):Math.max(bounds.w/(Math.max(.55,ratio)*1.46),bounds.h*.74,17);render();}
 function change(m){mode=m;bounds=drawWorld();inspect(null);$('mode').textContent=m==='year'?'Full calendar':'Active districts';$('district').setAttribute('aria-pressed',String(m==='district'));$('year').setAttribute('aria-pressed',String(m==='year'));fit();}
 function focus(d){const list=groups.get(d);if(!list)return;const [x,z]=pos(mode,d);target.set(x,1.9,z);scale=12;inspect(list[0]);render();}
 function rotate(x,y=0){theta+=x;elev=Math.min(1.53,Math.max(.25,elev+y));render();}
 function zoom(f){scale=Math.max(4,Math.min(1200,scale*f));render();}
 $('district').onclick=()=>change('district');$('year').onclick=()=>change('year');$('left').onclick=()=>rotate(-.27);$('right').onclick=()=>rotate(.27);$('in').onclick=()=>zoom(.76);$('out').onclick=()=>zoom(1.32);$('reset').onclick=()=>{inspect(null);fit()};select.onchange=()=>focus(select.value);
 $('light').onclick=()=>{day=!day;$('light').setAttribute('aria-pressed',String(day));$('light').textContent=day?'Return to dusk':'Daylight';scene.background=day?new T.Color(0xb4d5da):null;amb.intensity=day?3.1:2.0;lamp.intensity=day?3.2:3;render()};
 $('prev').onclick=()=>{inspect(groups.get(current.date)[current.k-1]);render()};$('next').onclick=()=>{inspect(groups.get(current.date)[current.k+1]);render()};
 const ray=new T.Raycaster();let drag=null;
 canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;drag={x:e.clientX,y:e.clientY,move:false};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||!e.isPrimary)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.move||Math.abs(dx)+Math.abs(dy)>4){drag={x:e.clientX,y:e.clientY,move:true};rotate(-dx*.008,dy*.007)}});
 canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('pointerup',e=>{if(!drag||!e.isPrimary)return;if(!drag.move){ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);const hit=ray.intersectObjects(pickables,false)[0];if(hit){inspect(hit.object.userData.building);render();}}drag=null;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.14));},{passive:false});
 canvas.addEventListener('keydown',e=>{const actions={ArrowLeft:()=>rotate(-.15),ArrowRight:()=>rotate(.15),ArrowUp:()=>rotate(0,.10),ArrowDown:()=>rotate(0,-.10),'+':()=>zoom(.81),'=':()=>zoom(.81),'-':()=>zoom(1.24)};if(actions[e.key]){e.preventDefault();actions[e.key]();}});
 let lastWidth=0;new ResizeObserver(()=>{if(!lastWidth){lastWidth=canvas.clientWidth;fit()}else render()}).observe(canvas);fit();
}
