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
  softwareCity(data,active,groups,inspect);return;
 }
 canvas.dataset.renderer='webgl';renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;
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
function softwareCity(data,active,groups,inspect){
 let cv=canvas,ctx=cv.getContext('2d');
 if(!ctx){cv=canvas.cloneNode();canvas.replaceWith(cv);ctx=cv.getContext('2d');}
 if(!ctx){
  status.hidden=false;status.textContent='This browser cannot draw the city. Select a date to inspect the contribution counts.';
  const s=$('dates');let q;s.onchange=()=>{q=groups.get(s.value)?.[0];inspect(q)};
  $('prev').onclick=()=>{q=groups.get(q.date)[q.k-1];inspect(q)};$('next').onclick=()=>{q=groups.get(q.date)[q.k+1];inspect(q)};return;
 }
 cv.dataset.renderer='canvas-3d';
 const calendar=new Map(data.map(([d],i)=>[d,i])),start=new Date(data[0][0]+'T00:00:00Z').getUTCDay(),cols=Math.ceil(Math.sqrt(active.length)),pxratio=Math.min(devicePixelRatio,1.75);
 let mode='district',day=false,theta=.5,elev=.83,scale=20,target=[0,0,0],current=null,lots=[],boxes=[],hits=[],drag=null;
 const colors=[['#b7ffdf','#58b6a0','#327f76'],['#ffdb9e','#d7965f','#9f5f49'],['#e8d6ff','#a68cda','#7064b2'],['#d7eefb','#89b4d4','#507aab']];
 function grid(d){const i=calendar.get(d)+start;if(mode==='year')return [Math.floor(i/7)*16,(i%7)*16];const j=active.findIndex(([x])=>x===d);return [(j%cols)*19,Math.floor(j/cols)*19];}
 function layout(){
  lots=(mode==='year'?data:active).map(([d,n])=>({d,n,p:grid(d)}));boxes=[];
  for(const [d,n] of active){
   const [x,z]=grid(d),side=Math.ceil(Math.sqrt(n)),space=12.9/side;
   for(const b of groups.get(d)){const i=b.k;boxes.push({b,x:x+((i%side)-(side-1)/2)*space,z:z+(Math.floor(i/side)-(side-1)/2)*space,w:Math.min(2.5,space*.74),h:2.1+((i*13+calendar.get(d)*3)%17)*.28,c:colors[(i+calendar.get(d))%colors.length]});}
  }
 }
 function render(){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dw=Math.round(w*pxratio),dh=Math.round(h*pxratio);if(cv.width!==dw||cv.height!==dh){cv.width=dw;cv.height=dh;}
  ctx.setTransform(pxratio,0,0,pxratio,0,0);ctx.clearRect(0,0,w,h);if(day){ctx.fillStyle='#b4d5da';ctx.fillRect(0,0,w,h);}
  const cs=Math.cos(theta),sn=Math.sin(theta),si=Math.sin(elev),co=Math.cos(elev),mag=h/(scale*2);
  const p=([x,y,z])=>{x-=target[0];y-=target[1];z-=target[2];return [w/2+(x*cs-z*sn)*mag,h/2+((x*sn+z*cs)*si-y*co)*mag,(x*sn+z*cs)*co+y*si];};
  function poly(points,fill,stroke){const path=new Path2D();path.moveTo(points[0][0],points[0][1]);for(const t of points.slice(1))path.lineTo(t[0],t[1]);path.closePath();ctx.fillStyle=fill;ctx.fill(path);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke(path);}return path;}
  const flat=(x,z,u,v,y=0)=>[[x-u/2,y,z-v/2],[x+u/2,y,z-v/2],[x+u/2,y,z+v/2],[x-u/2,y,z+v/2]];
  const bx=lots.map(t=>t.p[0]),bz=lots.map(t=>t.p[1]),l=Math.min(...bx),r=Math.max(...bx),f=Math.min(...bz),b=Math.max(...bz);
  poly(flat((l+r)/2,(f+b)/2,r-l+18.8,b-f+18.8,-.83).map(p),day?'#446985':'#203d50','#779ca6');
  poly(flat((l+r)/2,(f+b)/2,r-l+18,b-f+18,-.28).map(p),day?'#587e93':'#315768','#648591');
  for(const lot of lots)poly(flat(...lot.p,14.6,14.6).map(p),lot.n?(day?'#7ea3a0':'#466f72'):(day?'#91a5ac':'#314f62'),'#577d88');
  hits=[];const byDepth=boxes.slice().sort((a,b)=>p([a.x,0,a.z])[2]-p([b.x,0,b.z])[2]);
  byDepth.forEach(({b,x,z,w,h,c})=>{
   const bot=flat(x,z,w,w,.02),top=flat(x,z,w,w,h),edge=b===current?'#fff6ac':(day?'#395765':'#19384c');
   const zn=cs>=0?[3,2]:[0,1],xn=sn>=0?[1,2]:[0,3];
   [zn,xn].forEach(([i,j],side)=>{
    hits.push({b,path:poly([bot[i],bot[j],top[j],top[i]].map(p),c[side+1],edge)});
    ctx.strokeStyle=c[0];ctx.globalAlpha=.75;ctx.lineWidth=Math.max(.45,Math.min(2,.085*mag));
    for(let y=.65;y<h-.25;y+=.65){const line=(t)=>p([bot[i][0]+(bot[j][0]-bot[i][0])*t,y,bot[i][2]+(bot[j][2]-bot[i][2])*t]);const q=line(.26),r=line(.74);ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.stroke();}
    ctx.globalAlpha=1;
   });
   hits.push({b,path:poly(top.map(p),c[0],edge)});
  });
 }
 function focus(d){const q=groups.get(d);if(!q)return;const [x,z]=grid(d);target=[x,1.9,z];scale=12;pick(q[0]);}
 function pick(b){current=b||null;inspect(current);render();}
 function zoom(f){scale=Math.max(4,Math.min(1200,scale*f));render();}
 function rotate(x,y=0){theta+=x;elev=Math.max(.25,Math.min(1.53,elev+y));render();}
 function fit(){const a=lots.map(q=>q.p),xs=a.map(q=>q[0]),zs=a.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs)+18,h=Math.max(...zs)-Math.min(...zs)+18,ar=Math.max(.55,cv.clientWidth/Math.max(1,cv.clientHeight));target=[Math.min(...xs)+(w-18)/2,0,Math.min(...zs)+(h-18)/2];theta=.50;elev=.83;scale=mode==='year'?Math.max(w/(ar*1.8),w*.21):Math.max(w/(ar*1.46),h*.74,17);render();}
 function change(m){mode=m;layout();current=null;inspect(null);$('mode').textContent=m==='year'?'Full calendar':'Active districts';$('district').setAttribute('aria-pressed',String(m==='district'));$('year').setAttribute('aria-pressed',String(m==='year'));fit();}
 $('district').onclick=()=>change('district');$('year').onclick=()=>change('year');$('left').onclick=()=>rotate(-.27);$('right').onclick=()=>rotate(.27);$('in').onclick=()=>zoom(.76);$('out').onclick=()=>zoom(1.32);$('reset').onclick=()=>{current=null;inspect(null);fit()};
 $('dates').onchange=e=>focus(e.target.value);$('next').onclick=()=>pick(groups.get(current.date)[current.k+1]);$('prev').onclick=()=>pick(groups.get(current.date)[current.k-1]);
 $('light').onclick=()=>{day=!day;$('light').textContent=day?'Return to dusk':'Daylight';$('light').setAttribute('aria-pressed',String(day));render()};
 cv.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;drag={x:e.clientX,y:e.clientY,moved:false};cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(!drag||!e.isPrimary)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(drag.moved||Math.abs(x)+Math.abs(y)>4){drag={x:e.clientX,y:e.clientY,moved:true};rotate(-x*.008,y*.007);}});
 cv.addEventListener('pointercancel',()=>drag=null);
 cv.addEventListener('pointerup',e=>{if(!drag||!e.isPrimary)return;if(!drag.moved){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*pxratio,y=(e.clientY-r.top)*pxratio;for(let i=hits.length-1;i>=0;i--){if(ctx.isPointInPath(hits[i].path,x,y)){pick(hits[i].b);break;}}}drag=null;});
 cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.14));},{passive:false});
 cv.addEventListener('keydown',e=>{const keys={ArrowLeft:()=>rotate(-.15),ArrowRight:()=>rotate(.15),ArrowUp:()=>rotate(0,.10),ArrowDown:()=>rotate(0,-.10),'+':()=>zoom(.81),'=':()=>zoom(.81),'-':()=>zoom(1.24)};if(keys[e.key]){e.preventDefault();keys[e.key]();}});
 layout();fit();new ResizeObserver(render).observe(cv);
}
