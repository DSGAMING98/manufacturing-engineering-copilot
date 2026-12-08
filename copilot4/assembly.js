/* Interactive conceptual assembly viewer. No external scripts, no model-generated code. */
(function(root){
'use strict';
const SHAPES=new Set(['box','cylinder','ring','sphere','cone','gear','bearing']),EVIDENCE=new Set(['visible','user_stated','hypothetical']);
const vector=(a,lo,hi)=>Array.isArray(a)&&a.length===3&&a.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi);
function valid(a){
 if(!a||typeof a.title!=='string'||!Array.isArray(a.parts)||a.parts.length<1||a.parts.length>16||!Array.isArray(a.steps)||a.steps.length>6)return false;
 const ids=new Set();
 for(const p of a.parts){if(!p||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,32}$/.test(p.id)||ids.has(p.id)||typeof p.name!=='string'||!SHAPES.has(p.shape)||!EVIDENCE.has(p.evidence)||!vector(p.size,.05,20)||!vector(p.position,-20,20)||!vector(p.rotation,-360,360))return false;ids.add(p.id)}
 return a.steps.every(s=>s&&typeof s.title==='string'&&typeof s.action==='string'&&typeof s.verify==='string'&&Array.isArray(s.targets)&&s.targets.every(x=>ids.has(x))&&Array.isArray(s.edits)&&s.edits.length<=8&&s.edits.every(e=>e&&ids.has(e.id)&&Object.keys(e).every(k=>['id','size','position','rotation'].includes(k))&&Object.keys(e).length>1&&(!('size'in e)||vector(e.size,.05,20))&&(!('position'in e)||vector(e.position,-20,20))&&(!('rotation'in e)||vector(e.rotation,-360,360))));
}
const clone=x=>JSON.parse(JSON.stringify(x));
function stage(a,n){const p=clone(a.parts);for(const s of a.steps.slice(0,n))for(const e of s.edits){const t=p.find(x=>x.id===e.id);for(const k of ['size','position','rotation'])if(k in e)t[k]=e[k].slice()}return p}
function rotate(v,r){let [x,y,z]=v;const [a,b,c]=r.map(x=>x*Math.PI/180);[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];[x,y]=[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c)];return [x,y,z]}
function mesh(shape){
 const v=[],f=[];const add=p=>{v.push(p);return v.length-1};
 if(shape==='box'){for(const z of [-.5,.5])for(const y of [-.5,.5])for(const x of [-.5,.5])add([x,y,z]);f.push([0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]);return {v,f}}
 if(shape==='bearing'){
  // Generic bearing envelope: two races and visible rolling elements, not a bearing specification.
  function addMesh(m,transform){const offset=v.length;for(const p of m.v)add(transform(p));for(const face of m.f)f.push(face.map(i=>i+offset))}
  function annulus(inner,outer){const offset=v.length,n=32;for(const rad of [outer,inner])for(const y of [-.5,.5])for(let i=0;i<n;i++){const t=2*Math.PI*i/n;add([rad*Math.cos(t),y,rad*Math.sin(t)])}for(let i=0;i<n;i++){const k=(i+1)%n;for(const face of [[i,k,n+k,n+i],[2*n+i,3*n+i,3*n+k,2*n+k],[i,2*n+i,2*n+k,k],[n+i,n+k,3*n+k,3*n+i]])f.push(face.map(x=>offset+x))}}
  annulus(.405,.5);annulus(.22,.30);
  const ball=mesh('sphere');
  for(let i=0;i<10;i++){const t=2*Math.PI*i/10;addMesh(ball,p=>[.352*Math.cos(t)+p[0]*.098,p[1]*.66,.352*Math.sin(t)+p[2]*.098])}
  return {v,f}
 }
 const n=shape==='gear'?80:32;
 if(shape==='sphere'){const m=12;for(let j=0;j<=m;j++){const t=Math.PI*j/m;for(let i=0;i<n;i++){const q=2*Math.PI*i/n;add([.5*Math.sin(t)*Math.cos(q),.5*Math.cos(t),.5*Math.sin(t)*Math.sin(q)])}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=(i+1)%n;f.push([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])}return {v,f}}
 const ring=['ring','gear','bearing'].includes(shape),cone=shape==='cone';for(let j=0;j<(ring?4:2);j++){const y=j%2===0?-.5:.5,rad=j>=2?.28:cone&&j===1?0:.5;for(let i=0;i<n;i++){const t=2*Math.PI*i/n;const rr=shape==='gear'&&j<2&&i%4>=2?rad*.83:rad;add([rr*Math.cos(t),y,rr*Math.sin(t)])}}
 for(let i=0;i<n;i++){const k=(i+1)%n;f.push([i,k,n+k,n+i]);if(ring)f.push([2*n+i,3*n+i,3*n+k,2*n+k],[i,2*n+i,2*n+k,k],[n+i,n+k,3*n+k,3*n+i])}
 if(!ring){f.push(Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i))}return {v,f}
}
const cache=Object.fromEntries([...SHAPES].map(x=>[x,mesh(x)]));

// View-only layout: never mutate the model's engineering coordinates.
function layoutParts(parts,amount){
 const sorted=parts.slice().sort((a,b)=>a.position[0]-b.position[0]||a.position[1]-b.position[1]||a.position[2]-b.position[2]||a.id.localeCompare(b.id));
 let cursor=0;
 const laid=sorted.map(p=>{const radius=Math.hypot(...p.size)/2;const x=cursor+radius;cursor+=radius*2+Math.max(.25,radius*.2);return {p,x}});
 const center=cursor/2;
 return laid.map(({p,x})=>({...p,position:p.position.map((v,k)=>v*(1-amount)+(k===0?x-center:0)*amount)}));
}
function fitBounds(points,W,H,zoom=1){
 if(!points.length)return {scale:1,cx:0,cy:0};
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const [x,y] of points){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 return {scale:Math.min((W-100)/Math.max(.05,maxX-minX),(H-100)/Math.max(.05,maxY-minY))*zoom,cx:(minX+maxX)/2,cy:(minY+maxY)/2};
}


function diagnosis(a,i){const s=a.steps[i];if(!s)return null;const ids=[...new Set([...s.targets,...s.edits.map(e=>e.id)])];return {...s,targets:ids,problem:s.problem||'Potential issue: '+s.title,impact:s.impact||'Impact needs confirmation by inspection and measurement.',evidence:['reported','visible_anomaly'].includes(s.evidence)?s.evidence:'suspected'};}
function states(a,i){return {before:stage(a,i),after:stage(a,i+1),diagnostic:diagnosis(a,i)}}
function hasChange(before,after,ids){return ids.some(id=>{const p=before.find(x=>x.id===id),q=after.find(x=>x.id===id);return p&&q&&['position','size','rotation'].some(k=>p[k].some((v,i)=>Math.abs(v-q[k][i])>1e-8))})}
function mount(container,a){
 if(!valid(a))throw Error('Invalid conceptual assembly');container.replaceChildren();
 const el=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x},btn=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
 let issue=0,mode=a.steps.length?'issue':'assembly',explode=0,yaw=-35,pitch=25,zoom=1,selected=null,isolated=false,drag=null,hidden=false,labels=true,ghostHousing=true;
 const heading=el('h3',a.title),warning=el('p','Conceptual 3D • relative proportions • not manufacturing CAD. Faults and fixes require verification.'),canvas=el('canvas'),controls=el('div'),list=el('div'),info=el('div'),slider=el('input'),stageLabel=el('strong'),timeline=el('div'),modes=el('div');
 canvas.width=1000;canvas.height=650;canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive 3D diagnosis; drag to orbit, wheel to zoom.');canvas.style.cssText='width:100%;height:auto;background:#17272d;border-radius:10px;touch-action:none;cursor:grab;display:block';
 controls.className='row';modes.className='row';timeline.className='row';warning.className='small';list.className='row';info.className='card';slider.type='range';slider.min=0;slider.max=100;slider.value=0;slider.setAttribute('aria-label','Explode assembly');slider.style.width='100%';
 const switchMode=m=>{mode=m;isolated=false;explode=0;slider.value=0;zoom=1;refresh()};
 const problem=btn('Show issue',()=>switchMode('issue')),fix=btn('Show proposed fix',()=>switchMode('fix')),compare=btn('Compare issue / fix',()=>switchMode('compare')),assembled=btn('Original assembly',()=>switchMode('assembly'));
 const choose=i=>{issue=i;mode='issue';selected=null;isolated=false;hidden=false;explode=0;slider.value=0;zoom=1;refresh()};
 const prev=btn('Previous issue',()=>choose(Math.max(0,issue-1))),next=btn('Next issue',()=>choose(Math.min(a.steps.length-1,issue+1)));
 const reset=btn('Reset view',()=>{yaw=-35;pitch=25;zoom=1;explode=0;slider.value=0;selected=null;isolated=false;hidden=false;refresh()});
 const isolate=btn('Isolate part',()=>{if(selected){isolated=!isolated;zoom=1;refresh()}}),hyp=btn('Hide hypothetical',()=>{hidden=!hidden;refresh()});
 const exploded=btn('Fully exploded',()=>{explode=1;slider.value=100;zoom=1;refresh()}),fit=btn('Fit to view',()=>{zoom=1;refresh()}),labelToggle=btn('Hide part numbers',()=>{labels=!labels;refresh()}),ghost=btn('Solid housing',()=>{ghostHousing=!ghostHousing;refresh()});
 const download=btn('Export scene JSON',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)],{type:'application/json'}));const l=el('a');l.href=u;l.download='conceptual-assembly.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),500)});
 const save=btn('Expand 3D',()=>{if(container.requestFullscreen&&!document.fullscreenElement)container.requestFullscreen().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()});
 modes.append(problem,fix,compare,assembled);controls.append(exploded,fit,reset,isolate,hyp,labelToggle,ghost,download,save);container.append(heading,warning,stageLabel,timeline,modes,canvas,el('label','Exploded view'),slider,controls,list,info);
 const ctx=canvas.getContext('2d');let hit=[],faceHits=[];
 const camera=p=>rotate(p,[pitch,yaw,0]);
 function modelsFor(ps){
  return layoutParts(ps.filter(p=>(!isolated||selected===p.id)&&(!hidden||p.evidence!=='hypothetical')),isolated?0:explode).map(p=>{const m=cache[p.shape];return {p,m,verts:m.v.map(v=>camera(rotate(v.map((x,k)=>x*p.size[k]),p.rotation).map((x,k)=>x+p.position[k])))}});
 }
 function wrap(text,width,limit){let lines=[],line='';for(const w of String(text).split(/\s+/)){const test=line?line+' '+w:w;if(ctx.measureText(test).width>width&&line){lines.push(line);line=w}else line=test}if(line)lines.push(line);if(lines.length>limit){lines=lines.slice(0,limit);let last=lines[limit-1];while(last.length&&ctx.measureText(last+'…').width>width)last=last.slice(0,-1);lines[limit-1]=last+'…'}return lines}
 function drawScene(models,shared,W,H,x0,kind,d,changed){
  ctx.save();ctx.translate(x0,0);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();ctx.fillStyle='#17272d';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#2d4149';ctx.lineWidth=.7;for(let i=0;i<W;i+=50){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke()}for(let j=0;j<H;j+=50){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(W,j);ctx.stroke()}
  const active=!!d&&kind!=='assembly',isFix=kind==='fix',targets=new Set(active?d.targets:[]),accent=isFix?(changed?'#62d9ac':'#efb45f'):(d&&d.evidence!=='suspected'?'#f28d86':'#efb45f');
  const captionH=active?142:32,availH=H-captionH-26;
  const fit=fitBounds(shared,W,availH,zoom),project=p=>[W/2+(p[0]-fit.cx)*fit.scale,captionH+availH/2-(p[1]-fit.cy)*fit.scale,p[2]];
  const faces=[],local=[];const palette=['#91b7c5','#bec8d2','#a0a9bc','#a1c2af','#b5b6a4','#9db8d1'];
  for(const {p,m,verts} of models){
   const color=targets.has(p.id)?accent:selected===p.id?'#e1ebf1':palette[a.parts.findIndex(x=>x.id===p.id)%palette.length],isHousing=ghostHousing&&!isolated&&/housing|casing|cover|enclosure|shell|gearbox body/i.test(p.name);
   for(const face of m.f){const points=face.map(i=>project(verts[i]));const z=points.reduce((s,x)=>s+x[2],0)/points.length;faces.push({points,z,color,p,isHousing})}
   const c=project(camera(p.position));local.push({id:p.id,x:c[0],y:c[1],z:c[2],name:p.name,color,num:a.parts.findIndex(x=>x.id===p.id)+1});
  }
  faces.sort((a,b)=>a.z-b.z);for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.globalAlpha=f.isHousing?.16:f.p.evidence==='hypothetical'?.68:.96;ctx.fillStyle=f.color;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=f.isHousing?'#8da2ad':'#23343c';ctx.lineWidth=f.isHousing?1.2:.8;ctx.setLineDash(f.p.evidence==='hypothetical'||f.isHousing?[4,4]:[]);ctx.stroke();ctx.setLineDash([]);if(!f.isHousing)faceHits.push({...f,points:f.points.map(p=>[p[0]+x0,p[1],p[2]])})}
  if(labels){const used=[];const positions=[[0,-24],[24,-24],[-24,-24],[28,0],[-28,0],[0,24],[24,24],[-24,24],[0,-48],[48,0],[-48,0],[0,48]];const ranked=local.slice().sort((a,b)=>Number(targets.has(b.id))-Number(targets.has(a.id))||b.z-a.z);for(const h of ranked){if(targets.has(h.id))continue;const candidate=positions.map(([dx,dy])=>[h.x+dx,h.y+dy]).find(([x,y])=>x>=16&&x<=W-16&&y>=captionH+16&&y<=H-38&&used.every(([u,v])=>Math.hypot(u-x,v-y)>=29));if(!candidate)continue;const [x,y]=candidate;used.push(candidate);ctx.strokeStyle=h.color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=h.color;ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#17272d';ctx.fillText(String(h.num),x,y);ctx.textAlign='left';ctx.textBaseline='alphabetic';h.badge=[x,y]}}
  if(active){
   const marked=local.filter(h=>targets.has(h.id));const boxX=12,boxW=W-24,boxY=12,boxH=116;
   for(let j=0;j<marked.length;j++){const h=marked[j],x=boxX+boxW*(j+1)/(marked.length+1);ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,boxY+boxH);ctx.lineTo(x,boxY+boxH+9);ctx.lineTo(h.x,h.y);ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,8,0,Math.PI*2);ctx.fillStyle='#17272d';ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,3.5,0,Math.PI*2);ctx.fillStyle=accent;ctx.fill();h.badge=[h.x,h.y]}
   ctx.fillStyle='#101c22';ctx.fillRect(boxX,boxY,boxW,boxH);ctx.strokeStyle=accent;ctx.strokeRect(boxX,boxY,boxW,boxH);
   ctx.fillStyle=accent;ctx.font='bold 13px system-ui';ctx.fillText(isFix?(changed?'PROPOSED FIX • NOT VERIFIED':'RECOMMENDED ACTION • NO GEOMETRY CHANGE'):(d.evidence==='reported'?'REPORTED ISSUE':d.evidence==='visible_anomaly'?'VISIBLE ANOMALY • UNVERIFIED':'SUSPECTED ISSUE'),boxX+10,boxY+19);
   ctx.font='bold 17px system-ui';ctx.fillStyle='#edf5f6';const titles=wrap(d.title,boxW-20,1);ctx.fillText(titles[0]||'',boxX+10,boxY+42);
   ctx.font='14px system-ui';ctx.fillStyle='#d6e5e9';const lines=wrap(isFix?d.action:d.problem,boxW-20,3);lines.forEach((l,i)=>ctx.fillText(l,boxX+10,boxY+64+i*17));
   if(!marked.length){ctx.fillStyle=accent;ctx.font='12px system-ui';ctx.fillText('No visible target in current view; show all parts.',boxX+10,H-34)}
  }else{ctx.fillStyle='#b8cdd5';ctx.font='bold 13px system-ui';ctx.fillText('ORIGINAL CONCEPTUAL ASSEMBLY',12,23)}
  for(const h of local)hit.push({...h,x:h.x+x0,badge:h.badge?[h.badge[0]+x0,h.badge[1]]:undefined});
  ctx.fillStyle='#b8cdd5';ctx.font='12px system-ui';ctx.fillText('Orbit • zoom • click part',12,H-12);ctx.restore()
 }
 function draw(){const W=canvas.width,H=canvas.height;hit=[];faceHits=[];ctx.clearRect(0,0,W,H);
  const s=states(a,issue),before=modelsFor(mode==='assembly'?a.parts:s.before),after=modelsFor(s.after),d=s.diagnostic,changed=!!d&&hasChange(s.before,s.after,d.targets),shared=[...before,...after].flatMap(x=>x.verts);
  if(mode==='compare'&&d){drawScene(before,shared,W/2,H,0,'issue',d,changed);drawScene(after,shared,W/2,H,W/2,'fix',d,changed);ctx.strokeStyle='#b8cdd5';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke()}
  else if(mode==='fix'&&d)drawScene(after,shared,W,H,0,'fix',d,changed);
  else drawScene(before,mode==='assembly'?before.flatMap(x=>x.verts):shared,W,H,0,mode,d,changed)
 }
 function refresh(){
  const s=states(a,issue),d=s.diagnostic,changed=!!d&&hasChange(s.before,s.after,d.targets);
  [problem,fix,compare].forEach(b=>b.disabled=!d);[[problem,'issue'],[fix,'fix'],[compare,'compare'],[assembled,'assembly']].forEach(([b,m])=>b.setAttribute('aria-pressed',String(mode===m)));
  labelToggle.textContent=labels?'Hide part numbers':'Show part numbers';ghost.textContent=ghostHousing?'Solid housing':'Ghost housing';prev.disabled=issue===0;next.disabled=issue>=a.steps.length-1;isolate.disabled=!selected;isolate.textContent=isolated?'Show all':'Isolate part';hyp.textContent=hidden?'Show hypothetical':'Hide hypothetical';
  stageLabel.textContent=d?'Diagnosis '+(issue+1)+' / '+a.steps.length+' · '+d.title:'Assembly only: no linked diagnosis provided.';
  timeline.replaceChildren();if(d){timeline.append(prev);a.steps.forEach((s,i)=>{const b=btn((i+1)+'. '+s.title,()=>choose(i));b.setAttribute('aria-pressed',String(issue===i));timeline.append(b)});timeline.append(next)}
  list.replaceChildren();for(const p of a.parts){const b=btn((a.parts.indexOf(p)+1)+'. '+p.name,()=>{selected=p.id;refresh()});b.setAttribute('aria-pressed',String(selected===p.id));list.append(b)}
  info.replaceChildren();if(d){const names=d.targets.map(id=>a.parts.find(p=>p.id===id)?.name).filter(Boolean).join(', ');info.append(el('b','Affected components'),el('p',names||'No target supplied'),el('b','What may be wrong'),el('p',d.problem),el('b','Why it matters'),el('p',d.impact),el('b','Recommended correction'),el('p',d.action),el('b','How to verify'),el('p',d.verify),el('p',changed?'Geometry change illustrates a candidate correction, not a verified repair.':'Inspection or replacement advice only; geometry intentionally unchanged.'))}else info.append(el('p','Select a component to inspect its evidence.'));
  if(selected){const p=a.parts.find(x=>x.id===selected);info.append(el('b',p.name+' · '+p.evidence.replace('_',' ')),el('p',p.note||'No additional evidence.'))}draw()
 }
 slider.oninput=()=>{explode=Number(slider.value)/100;draw()};
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.6;pitch=Math.max(-89,Math.min(89,pitch+(e.clientY-drag.y)*.6));drag.x=e.clientX;drag.y=e.clientY;draw()};
 canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;const h=hit.find(h=>h.badge&&Math.hypot(h.badge[0]-x,h.badge[1]-y)<15);const inside=points=>{let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)yes=!yes}return yes};const f=faceHits.slice().reverse().find(f=>inside(f.points));if(h||f){selected=h?h.id:f.p.id;refresh()}}drag=null};
 canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.35,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));draw()},{passive:false});
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0);pitch=Math.max(-89,Math.min(89,pitch+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0)));draw()}};
 refresh()
}
const example={title:'Illustrative magnetic smartwatch charger',parts:[
{id:'housing',name:'Charger housing',shape:'cylinder',size:[5,.65,5],position:[0,0,0],rotation:[0,0,0],evidence:'hypothetical',note:'Generic puck shape; not a reconstruction of a specific charger.'},
{id:'coil',name:'Transmitter coil',shape:'ring',size:[4,.18,4],position:[0,.48,0],rotation:[0,0,0],evidence:'hypothetical',note:'Illustrative coil position. Verify against authorized teardown or drawing.'},
{id:'watch',name:'Watch body',shape:'box',size:[3.7,.85,3.7],position:[.9,1.3,0],rotation:[0,0,0],evidence:'hypothetical',note:'Illustrative offset, not a measured defect.'},
{id:'receiver',name:'Receiver coil',shape:'ring',size:[3.1,.15,3.1],position:[.9,.78,0],rotation:[0,0,0],evidence:'hypothetical',note:'Hidden internal structure is assumed for the demonstration.'}],steps:[{title:'Inspect alignment',action:'Disconnect if overheating. Inspect placement, debris and approved charger compatibility.',verify:'Confirm whether the temperature rise correlates with misalignment under manufacturer-approved conditions.',targets:['coil','receiver'],edits:[]},{title:'Illustrate centered placement',action:'Show the watch and receiver centered over the transmitter. This is a diagnostic hypothesis, not proof of a repair.',verify:'Compare temperature and input power only under safe authorized test conditions. Seek qualified service if excessive heat persists.',targets:['watch','receiver'],edits:[{id:'watch',position:[0,1.3,0]},{id:'receiver',position:[0,.78,0]}]}]};

const P=(id,name,shape,size,position,rotation=[0,0,0])=>({id,name,shape,size,position,rotation,evidence:'hypothetical',note:'Illustrative benchmark geometry, not a measured product.'});
const benchmarks={
 gearbox:{title:'Gearbox · synthetic alignment benchmark',parts:[
 P('base','Housing base','box',[11,.5,8],[0,-1,0]),
 P('shaftA','Input shaft','cylinder',[.65,8,.65],[-2,0,0],[90,0,0]),
 P('shaftB','Output shaft','cylinder',[.8,8,.8],[2,0,.6],[90,0,0]),
 P('gearA','Pinion (illustrative teeth)','gear',[3.1,1.1,3.1],[-2,0,0],[90,0,0]),
 P('gearB','Driven gear (illustrative teeth)','gear',[5.1,1.1,5.1],[2,0,.6],[90,0,0]),
 P('bearingA','Input bearing','bearing',[1.7,.7,1.7],[-2,0,2.8],[90,0,0]),
 P('bearingB','Output bearing','bearing',[1.9,.7,1.9],[2,0,2.8],[90,0,0])
 ],steps:[
 {title:'Axial gear offset',problem:'The driven gear is deliberately offset along its shaft in this synthetic case.',impact:'Reduced face overlap may concentrate tooth loading and increase wear.',evidence:'reported',targets:['gearB','gearA'],action:'Illustrate matching gear face positions; use approved shimming or seating procedure only after measuring.',verify:'Check face alignment, backlash and contact pattern against manufacturer tolerances.',edits:[{id:'gearB',position:[2,0,0]}]},
 {title:'Bearing condition',problem:'Noise and heating could indicate bearing wear or inadequate lubrication; neither is proven by a model.',impact:'Wear and poor lubrication can increase friction and vibration.',evidence:'suspected',targets:['bearingB'],action:'Inspect bearing condition and lubrication; replace only if inspection confirms damage.',verify:'Qualified technician checks play, vibration and lubricant specification after isolation.',edits:[]}
 ]},
 bearing:{title:'Bearing and shaft · synthetic seating benchmark',parts:[
 P('shaft','Shaft','cylinder',[1.25,9,1.25],[0,0,0],[0,0,90]),
 P('shoulder','Shaft shoulder','cylinder',[2.05,.7,2.05],[-1,0,0],[0,0,90]),
 P('bearing','Bearing envelope','bearing',[3,1.25,3],[.7,0,0],[0,0,90]),
 P('support','Support base','box',[4,.65,4],[.7,-2,0]),
 P('end','End washer','ring',[1.9,.25,1.9],[2.1,0,0],[0,0,90])
 ],steps:[
 {title:'Bearing not seated at shoulder',problem:'A deliberately exaggerated axial gap is shown between the bearing and shoulder.',impact:'Incorrect axial seating can affect positioning, load transfer and service life.',evidence:'reported',targets:['bearing','shoulder'],action:'Illustrate seating the bearing inner ring against the shoulder; use the specified fit and approved assembly method.',verify:'Verify shoulder face contact, axial clearance/preload and fit from the actual design specification.',edits:[{id:'bearing',position:[-.025,0,0]}]},
 {title:'Suspected shaft runout',problem:'Runout cannot be diagnosed reliably from a static image.',impact:'Excessive runout can raise vibration and uneven bearing loads.',evidence:'suspected',targets:['shaft'],action:'Measure runout before deciding whether to realign or replace the shaft.',verify:'Use a suitable dial indicator and compare measured runout to drawing tolerances.',edits:[]}
 ]}
};

const api={valid,stage,mesh,mount,example,fitBounds,layoutParts,diagnosis,states,hasChange,benchmarks};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AssemblyViewer=api;
})(typeof globalThis!=='undefined'?globalThis:this);
