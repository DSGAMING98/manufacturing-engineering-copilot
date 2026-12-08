/* Interactive conceptual assembly viewer. No external scripts, no model-generated code. */
(function(root){
'use strict';
const SHAPES=new Set(['box','cylinder','ring','sphere','cone']),EVIDENCE=new Set(['visible','user_stated','hypothetical']);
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
 const n=32;
 if(shape==='sphere'){const m=12;for(let j=0;j<=m;j++){const t=Math.PI*j/m;for(let i=0;i<n;i++){const q=2*Math.PI*i/n;add([.5*Math.sin(t)*Math.cos(q),.5*Math.cos(t),.5*Math.sin(t)*Math.sin(q)])}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=(i+1)%n;f.push([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])}return {v,f}}
 const ring=shape==='ring',cone=shape==='cone';for(let j=0;j<(ring?4:2);j++){const y=j%2===0?-.5:.5,rad=j>=2?.28:cone&&j===1?0:.5;for(let i=0;i<n;i++){const t=2*Math.PI*i/n;add([rad*Math.cos(t),y,rad*Math.sin(t)])}}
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

function mount(container,a){
 if(!valid(a))throw Error('Invalid conceptual assembly');container.replaceChildren();
 const el=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x},btn=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
 let step=0,explode=.75,yaw=-35,pitch=25,zoom=1,selected=null,isolated=false,drag=null,hidden=false,labels=true,ghostHousing=true;
 const heading=el('h3',a.title),warning=el('p','Conceptual 3D • relative proportions • not manufacturing CAD. Dashed outlines = hypothetical components.'),canvas=el('canvas'),controls=el('div'),list=el('div'),info=el('div'),slider=el('input'),stageLabel=el('strong');
 canvas.width=900;canvas.height=550;canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive 3D conceptual assembly. Drag to orbit; scroll to zoom.');canvas.style.cssText='width:100%;height:auto;background:#17272d;border-radius:10px;touch-action:none;cursor:grab;display:block';
 controls.className='row';warning.className='small';list.className='row';info.className='card';slider.type='range';slider.min=0;slider.max=100;slider.value=75;slider.setAttribute('aria-label','Explode assembly');slider.style.width='100%';
 const prev=btn('Previous',()=>{step=Math.max(0,step-1);refresh()}),next=btn('Next correction',()=>{step=Math.min(a.steps.length,step+1);refresh()});
 const reset=btn('Reset view',()=>{yaw=-35;pitch=25;zoom=1;explode=.75;slider.value=75;selected=null;isolated=false;refresh()});
 const isolate=btn('Isolate part',()=>{if(selected){isolated=!isolated;refresh()}}),hyp=btn('Hide hypothetical',()=>{hidden=!hidden;refresh()});
 const assembled=btn('Assembled',()=>{explode=0;slider.value=0;zoom=1;refresh()}),exploded=btn('Fully exploded',()=>{explode=1;slider.value=100;zoom=1;refresh()}),fit=btn('Fit to view',()=>{zoom=1;refresh()}),labelToggle=btn('Hide labels',()=>{labels=!labels;refresh()}),ghost=btn('Solid housing',()=>{ghostHousing=!ghostHousing;refresh()});
 const download=btn('Export scene JSON',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)],{type:'application/json'}));const l=el('a');l.href=u;l.download='conceptual-assembly.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),500)});
 const save=btn('Expand 3D',()=>{if(container.requestFullscreen&&!document.fullscreenElement)container.requestFullscreen().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()});
 controls.append(assembled,exploded,fit,prev,next,reset,isolate,hyp,labelToggle,ghost,download,save);container.append(heading,warning,canvas,el('label','Exploded view'),slider,controls,stageLabel,list,info);
 const ctx=canvas.getContext('2d');let hit=[],faceHits=[];
 function draw(){
  const W=canvas.width,H=canvas.height;ctx.fillStyle='#17272d';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#2d4149';ctx.lineWidth=1;for(let i=0;i<W;i+=45){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke()}for(let j=0;j<H;j+=45){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(W,j);ctx.stroke()}
  const ps=stage(a,step).filter(p=>(!isolated||selected===p.id)&&(!hidden||p.evidence!=='hypothetical'));
  const targets=new Set(step?a.steps[step-1].targets:[]);
  const arranged=layoutParts(ps,isolated?0:explode);
  const camera=p=>rotate(p,[pitch,yaw,0]);
  const models=arranged.map(p=>{const m=cache[p.shape];return {p,m,verts:m.v.map(v=>camera(rotate(v.map((x,k)=>x*p.size[k]),p.rotation).map((x,k)=>x+p.position[k])))}});
  const fit=fitBounds(models.flatMap(x=>x.verts),W,H,zoom);
  const project=p=>[W/2+(p[0]-fit.cx)*fit.scale,H/2-(p[1]-fit.cy)*fit.scale,p[2]];
  const faces=[];hit=[];faceHits=[];
  const palette=['#91b7c5','#bec8d2','#a0a9bc','#a1c2af','#b5b6a4','#9db8d1'];
  for(const {p,m,verts} of models){
   const color=targets.has(p.id)?(step&&a.steps[step-1].edits.some(e=>e.id===p.id)?'#55c8a2':'#efaf63'):selected===p.id?'#e1ebf1':palette[a.parts.findIndex(x=>x.id===p.id)%palette.length];
   const isHousing=ghostHousing&&!isolated&&/housing|casing|cover|enclosure|shell|gearbox body/i.test(p.name);
   for(const face of m.f){const points=face.map(i=>project(verts[i]));const z=points.reduce((s,x)=>s+x[2],0)/points.length;faces.push({points,z,color,p,isHousing})}
   const c=project(camera(p.position));hit.push({id:p.id,x:c[0],y:c[1],z:c[2],name:p.name,color,num:a.parts.findIndex(x=>x.id===p.id)+1});
  }
  faces.sort((a,b)=>a.z-b.z);for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.globalAlpha=f.isHousing?.16:f.p.evidence==='hypothetical'?.58:.95;ctx.fillStyle=f.color;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=f.isHousing?'#8da2ad':'#23343c';ctx.lineWidth=f.isHousing?1.2:.75;ctx.setLineDash(f.p.evidence==='hypothetical'||f.isHousing?[4,4]:[]);ctx.stroke();ctx.setLineDash([]);if(!f.isHousing)faceHits.push(f)}
  // Non-overlapping numbered badges with short leader lines. Full names are in the component legend.
  if(labels){const used=[];const positions=[[0,-24],[24,-24],[-24,-24],[28,0],[-28,0],[0,24],[24,24],[-24,24],[0,-48],[48,0],[-48,0],[0,48]];
   const ranked=hit.slice().sort((a,b)=>(b.id===selected)-(a.id===selected)||Number(targets.has(b.id))-Number(targets.has(a.id))||b.z-a.z);
   for(const h of ranked){
    const candidate=positions.map(([dx,dy])=>[h.x+dx,h.y+dy]).find(([x,y])=>x>=16&&x<=W-16&&y>=16&&y<=H-38&&used.every(([u,v])=>Math.hypot(u-x,v-y)>=29));
    if(!candidate)continue;
    const [x,y]=candidate;used.push(candidate);ctx.strokeStyle=h.color;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=h.color;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#17272d';ctx.fillText(String(h.num),x,y);ctx.textAlign='left';ctx.textBaseline='alphabetic';h.badge=[x,y];
   }
  }
  ctx.font='13px system-ui';ctx.fillStyle='#b8cdd5';ctx.fillText('Drag to orbit • wheel to zoom • click part or number',16,H-16);
 }
 function refresh(){labelToggle.textContent=labels?'Hide labels':'Show labels';ghost.textContent=ghostHousing?'Solid housing':'Ghost housing';prev.disabled=step===0;next.disabled=step===a.steps.length;isolate.disabled=!selected;isolate.textContent=isolated?'Show all':'Isolate part';hyp.textContent=hidden?'Show hypothetical':'Hide hypothetical';stageLabel.textContent=step?step+' / '+a.steps.length+' · '+a.steps[step-1].title:'Original conceptual assembly';list.replaceChildren();for(const p of stage(a,step)){const b=btn((a.parts.findIndex(x=>x.id===p.id)+1)+'. '+p.name,()=>{selected=p.id;refresh()});b.setAttribute('aria-pressed',String(selected===p.id));list.append(b)}info.replaceChildren();if(step){const s=a.steps[step-1];info.append(el('b','Candidate action'),el('p',s.action),el('b','Verification before implementation'),el('p',s.verify));}else info.append(el('p','Select a component or advance to a correction step.'));if(selected){const p=a.parts.find(x=>x.id===selected);info.append(el('b',p.name+' · '+p.evidence.replace('_',' ')),el('p',p.note||'No additional evidence.'));}draw()}
 slider.oninput=()=>{explode=Number(slider.value)/100;draw()};
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.6;pitch=Math.max(-89,Math.min(89,pitch+(e.clientY-drag.y)*.6));drag.x=e.clientX;drag.y=e.clientY;draw()};
 canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;const h=hit.find(h=>h.badge&&Math.hypot(h.badge[0]-x,h.badge[1]-y)<15);const inside=points=>{let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)yes=!yes}return yes};const f=faceHits.slice().reverse().find(f=>inside(f.points));if(h||f){selected=h?h.id:f.p.id;refresh()}}drag=null};
 canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.35,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));draw()},{passive:false});
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();yaw+=(e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0);pitch=Math.max(-89,Math.min(89,pitch+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0)));draw()}};
 refresh();
}
const example={title:'Illustrative magnetic smartwatch charger',parts:[
{id:'housing',name:'Charger housing',shape:'cylinder',size:[5,.65,5],position:[0,0,0],rotation:[0,0,0],evidence:'hypothetical',note:'Generic puck shape; not a reconstruction of a specific charger.'},
{id:'coil',name:'Transmitter coil',shape:'ring',size:[4,.18,4],position:[0,.48,0],rotation:[0,0,0],evidence:'hypothetical',note:'Illustrative coil position. Verify against authorized teardown or drawing.'},
{id:'watch',name:'Watch body',shape:'box',size:[3.7,.85,3.7],position:[.9,1.3,0],rotation:[0,0,0],evidence:'hypothetical',note:'Illustrative offset, not a measured defect.'},
{id:'receiver',name:'Receiver coil',shape:'ring',size:[3.1,.15,3.1],position:[.9,.78,0],rotation:[0,0,0],evidence:'hypothetical',note:'Hidden internal structure is assumed for the demonstration.'}],steps:[{title:'Inspect alignment',action:'Disconnect if overheating. Inspect placement, debris and approved charger compatibility.',verify:'Confirm whether the temperature rise correlates with misalignment under manufacturer-approved conditions.',targets:['coil','receiver'],edits:[]},{title:'Illustrate centered placement',action:'Show the watch and receiver centered over the transmitter. This is a diagnostic hypothesis, not proof of a repair.',verify:'Compare temperature and input power only under safe authorized test conditions. Seek qualified service if excessive heat persists.',targets:['watch','receiver'],edits:[{id:'watch',position:[0,1.3,0]},{id:'receiver',position:[0,.78,0]}]}]};
const api={valid,stage,mesh,mount,example,fitBounds,layoutParts};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AssemblyViewer=api;
})(typeof globalThis!=='undefined'?globalThis:this);
