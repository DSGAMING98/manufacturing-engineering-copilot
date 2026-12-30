/* Interactive conceptual assembly viewer. No external scripts, no model-generated code. */
(function(root){
'use strict';
const SHAPES=new Set(['box','cylinder','ring','sphere','cone','gear','bearing','tube','wheel_rim','grousers','spoked_hub']),EVIDENCE=new Set(['visible','user_stated','hypothetical']);
const DAMAGE=new Set(['wheel_rim','grousers']),OPS=new Set(['inspect','adjust','replace','repair']);
const damageValid=x=>Array.isArray(x)&&x.length<=8&&new Set(x).size===x.length&&x.every(v=>Number.isInteger(v)&&v>=0&&v<24);
const operation=s=>s.operation||(s.edits.length?'adjust':'inspect');
const vector=(a,lo,hi)=>Array.isArray(a)&&a.length===3&&a.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi);
function valid(a){
 if(!a||typeof a.title!=='string'||!Array.isArray(a.parts)||a.parts.length<1||a.parts.length>16||!Array.isArray(a.steps)||a.steps.length>6)return false;
 const ids=new Set();
 for(const p of a.parts){if(!p||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,32}$/.test(p.id)||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||!SHAPES.has(p.shape)||!EVIDENCE.has(p.evidence)||!vector(p.size,.05,20)||!vector(p.position,-20,20)||!vector(p.rotation,-360,360)||('damage'in p&&(!DAMAGE.has(p.shape)||!damageValid(p.damage))))return false;ids.add(p.id)}
 const byId=Object.fromEntries(a.parts.map(p=>[p.id,p]));
 return a.steps.every(s=>s&&typeof s.title==='string'&&typeof s.action==='string'&&typeof s.verify==='string'&&Array.isArray(s.targets)&&s.targets.length>0&&s.targets.length<=16&&s.targets.every(x=>ids.has(x))&&Array.isArray(s.edits)&&s.edits.length<=8&&OPS.has(operation(s))&&!(operation(s)==='inspect'&&s.edits.length)&&!(operation(s)==='replace'&&!s.edits.length&&s.targets.length>2)&&(!('procedure'in s)||(Array.isArray(s.procedure)&&s.procedure.length<=5&&s.procedure.every(x=>typeof x==='string'&&x.trim()&&x.length<=300)))&&s.edits.every(e=>e&&ids.has(e.id)&&Object.keys(e).every(k=>['id','size','position','rotation','damage'].includes(k))&&Object.keys(e).length>1&&(!('size'in e)||vector(e.size,.05,20))&&(!('position'in e)||vector(e.position,-20,20))&&(!('rotation'in e)||vector(e.rotation,-360,360))&&(!('damage'in e)||(DAMAGE.has(byId[e.id].shape)&&damageValid(e.damage)&&['replace','repair'].includes(operation(s))))));

}
const clone=x=>JSON.parse(JSON.stringify(x));
function stage(a,n){const p=clone(a.parts);for(const s of a.steps.slice(0,n))for(const e of s.edits){const t=p.find(x=>x.id===e.id);for(const k of ['size','position','rotation','damage'])if(k in e)t[k]=e[k].slice()}return p}
function rotate(v,r){let [x,y,z]=v;const [a,b,c]=r.map(x=>x*Math.PI/180);[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];[x,y]=[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c)];return [x,y,z]}
function mesh(shape,damage=[],resolution=32){
 const v=[],f=[];const add=p=>{v.push(p);return v.length-1};
 // A bounded parametric shell with actual open cells and thickness. The 24
 // sectors are illustrative, not image-derived measurements.
 const tau=Math.PI*2;
 const addMesh=(m,transform)=>{const offset=v.length;for(const p of m.v)add(transform(p));for(const face of m.f)f.push(face.map(i=>i+offset))};
 const quad=(a,b,c,d)=>f.push([add(a),add(b),add(c),add(d)]);
 if(shape==='wheel_rim'||shape==='tube'){
  const n=shape==='tube'?48:72,ys=shape==='tube'?[-.5,.5]:[-.5,-.36,-.16,.16,.36,.5],rows=ys.length-1,outer=.5,inner=shape==='tube'?.445:.478;
  const absent=(i,j)=>shape==='wheel_rim'&&j>=1&&j<=3&&i%3!==2&&damage.includes(Math.floor(i/3));
  const point=(r,i,j)=>[r*Math.cos(tau*i/n),ys[j],r*Math.sin(tau*i/n)];
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   if(absent(i,j))continue;
   const k=(i+1)%n,prev=(i+n-1)%n;
   const a=point(outer,i,j),b=point(outer,k,j),c=point(outer,k,j+1),d=point(outer,i,j+1);
   const A=point(inner,i,j),B=point(inner,k,j),C=point(inner,k,j+1),D=point(inner,i,j+1);
   quad(a,b,c,d);quad(D,C,B,A);
   if(j===0||absent(i,j-1))quad(a,A,B,b);
   if(j===rows-1||absent(i,j+1))quad(d,c,C,D);
   if(absent(prev,j))quad(a,d,D,A);
   if(absent(k,j))quad(b,B,C,c);
  }
  if(shape==='wheel_rim'){
   // Reinforced rim lips; no solid disks filling the open shell.
   const lip=mesh('tube');
   for(const y of [-.465,.465])addMesh(lip,p=>[p[0],y+p[1]*.07,p[2]]);
  }
  return {v,f}
 }
 if(shape==='grousers'){
  for(let i=0;i<24;i++){
   const bent=damage.includes(i),angle=tau*i/24,rows=[-.48,-.24,0,.24,.48];
   const section=(y,j)=>{const t=angle+(.10-Math.abs(y)*.20)+(bent&&j>1?.055*j:0),base=.456,top=bent&&j>0&&j<4?.469:.5,w=.021;
    return [[base,y,t-w],[top,y,t-w],[top,y,t+w],[base,y,t+w]].map(([r,y,t])=>[r*Math.cos(t),y,r*Math.sin(t)])};
   const offset=v.length;rows.forEach((y,j)=>section(y,j).forEach(add));const face=xs=>f.push(xs.map(x=>offset+x));
   face([0,3,2,1]);face([16,17,18,19]);
   for(let j=0;j<4;j++)for(let k=0;k<4;k++)face([j*4+k,j*4+(k+1)%4,(j+1)*4+(k+1)%4,(j+1)*4+k]);
  }
  return {v,f}
 }
 if(shape==='spoked_hub'){
  addMesh(mesh('ring'),p=>[p[0]*.46,p[1],p[2]*.46]);
  addMesh(mesh('tube'),p=>[p[0],p[1]*.75,p[2]]);
  for(let i=0;i<6;i++){
   const t=tau*i/6;addMesh(mesh('box'),p=>{const x=.32+p[0]*.33,z=p[2]*.068;return [x*Math.cos(t)-z*Math.sin(t),p[1]*.65,x*Math.sin(t)+z*Math.cos(t)]});
  }
  return {v,f}
 }
 if(shape==='box'){for(const z of [-.5,.5])for(const y of [-.5,.5])for(const x of [-.5,.5])add([x,y,z]);f.push([0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]);return {v,f}}
 if(shape==='bearing'){
  // Generic bearing envelope: two races and visible rolling elements, not a bearing specification.
  function addMesh(m,transform){const offset=v.length;for(const p of m.v)add(transform(p));for(const face of m.f)f.push(face.map(i=>i+offset))}
  function annulus(inner,outer){const offset=v.length,n=32;for(const rad of [outer,inner])for(const y of [-.5,.5])for(let i=0;i<n;i++){const t=2*Math.PI*i/n;add([rad*Math.cos(t),y,rad*Math.sin(t)])}for(let i=0;i<n;i++){const k=(i+1)%n;for(const face of [[i,k,n+k,n+i],[2*n+i,3*n+i,3*n+k,2*n+k],[i,2*n+i,2*n+k,k],[n+i,n+k,3*n+k,3*n+i]])f.push(face.map(x=>offset+x))}}
  annulus(.405,.5);annulus(.22,.30);
  const ball=mesh('sphere',[],12);
  for(let i=0;i<10;i++){const t=2*Math.PI*i/10;addMesh(ball,p=>[.352*Math.cos(t)+p[0]*.098,p[1]*.66,.352*Math.sin(t)+p[2]*.098])}
  return {v,f}
 }
 const n=shape==='gear'?80:resolution;
 if(shape==='sphere'){const m=resolution===12?7:12;for(let j=0;j<=m;j++){const t=Math.PI*j/m;for(let i=0;i<n;i++){const q=2*Math.PI*i/n;add([.5*Math.sin(t)*Math.cos(q),.5*Math.cos(t),.5*Math.sin(t)*Math.sin(q)])}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=(i+1)%n;f.push([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i])}return {v,f}}
 const ring=['ring','gear','bearing'].includes(shape),cone=shape==='cone';for(let j=0;j<(ring?4:2);j++){const y=j%2===0?-.5:.5,rad=j>=2?.28:cone&&j===1?0:.5;for(let i=0;i<n;i++){const t=2*Math.PI*i/n;const rr=shape==='gear'&&j<2&&i%4>=2?rad*.83:rad;add([rr*Math.cos(t),y,rr*Math.sin(t)])}}
 for(let i=0;i<n;i++){const k=(i+1)%n;f.push([i,k,n+k,n+i]);if(ring)f.push([2*n+i,3*n+i,3*n+k,2*n+k],[i,2*n+i,2*n+k,k],[n+i,n+k,3*n+k,3*n+i])}
 if(!ring){f.push(Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i))}return {v,f}
}
const cache=Object.fromEntries([...SHAPES].map(x=>[x,mesh(x)]));
const disposers=new WeakMap();
function unmount(x){disposers.get(x)?.();disposers.delete(x)}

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
 return {scale:Math.min(Math.max(10,W-100)/Math.max(.05,maxX-minX),Math.max(10,H-100)/Math.max(.05,maxY-minY))*zoom,cx:(minX+maxX)/2,cy:(minY+maxY)/2};
}


function diagnosis(a,i){const s=a.steps[i];if(!s)return null;const ids=[...new Set([...s.targets,...s.edits.map(e=>e.id)])];return {...s,targets:ids,problem:s.problem||'Potential issue: '+s.title,impact:s.impact||'Impact needs confirmation by inspection and measurement.',evidence:['reported','visible_anomaly'].includes(s.evidence)?s.evidence:'suspected'};}
function states(a,i){return {before:stage(a,i),after:stage(a,i+1),diagnostic:diagnosis(a,i)}}
function hasChange(before,after,ids){return ids.some(id=>{const p=before.find(x=>x.id===id),q=after.find(x=>x.id===id);return p&&q&&(['position','size','rotation'].some(k=>p[k].some((v,i)=>Math.abs(v-q[k][i])>1e-8))||JSON.stringify(p.damage||[])!==JSON.stringify(q.damage||[]))})}
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function frameAt(a,i,t){
 const {before,after,diagnostic:d}=states(a,i);t=clamp(t);
 if(!d)return {parts:before,phase:'assembly',label:'Original assembly'};
 const op=operation(d),changed=hasChange(before,after,d.targets),u=ease((t-.24)/.52),phase=t<.24?'inspect':t<.76?'intervention':'verify';
 const moving=op==='replace'?new Set(d.edits.length?d.edits.map(e=>e.id):d.targets):new Set();
 const distance=Math.max(1,...before.filter(p=>moving.has(p.id)).map(p=>Math.max(...p.size)*.62));
 const parts=before.map((p,j)=>{
  const q=after[j],replace=moving.has(p.id),v=replace?(u<.5?0:1):u;
  const out={...p};for(const k of ['size','position','rotation'])out[k]=p[k].map((x,n)=>x+(q[k][n]-x)*v);
  if('damage'in p||'damage'in q)out.damage=(u<.5?p.damage:q.damage)||[];
  if(replace){
   // Illustrative separation and reseating, not an interference-checked path.
   const axis=rotate([0,1,0],p.rotation),offset=u===0||u===1?0:Math.sin(Math.PI*u)*distance;
   out.position=out.position.map((x,n)=>x+axis[n]*offset);
   if(u>0&&u<1)out.alpha=1-.80*Math.sin(Math.PI*u)**4;
  }
  return out
 });
 const label=phase==='inspect'?'Locate / inspect fault':phase==='verify'?'Verify against specification':op==='replace'?'Illustrative removal / replacement':changed?'Illustrate proposed correction':'Inspection / recommendation only';
 return {parts,phase,label,changed,op}
}
function planText(a){
 const lines=[a.title,'CONCEPTUAL REPAIR PLAN — not a certified service procedure.','Use approved procedures and independent engineering verification.'];
 if(a.partial)lines.push('PARTIAL PLAN: invalid stages were omitted.');
 a.steps.forEach((s,i)=>{const d=diagnosis(a,i);lines.push('',(i+1)+'. '+s.title,'Affected: '+d.targets.map(id=>a.parts.find(p=>p.id===id)?.name).join(', '),'Evidence: '+d.evidence.replace('_',' '),'Issue: '+d.problem,'Impact: '+d.impact,'Proposed action: '+d.action);(s.procedure||[]).forEach((x,j)=>lines.push('  '+(j+1)+'. '+x));lines.push('Verification: '+d.verify)});
 return lines.join('\n')
}
// Compose the procedural wheel primitives on their intended shared axes.
// This is a labeled, illustrative visual convention, not a physical fit solver.
function prepareVisualScene(input){
 const a=clone(input),parts=a.parts,changed=new Set();
 const explicitEdit=(id,keys)=>a.steps.some(s=>s.edits.some(e=>e.id===id&&keys.some(k=>k in e)));
 const sameCenter=(p,q)=>p.position.every((x,i)=>Math.abs(x-q.position[i])<1e-6);
 const sameAxis=(p,q)=>{const u=rotate([0,1,0],p.rotation),v=rotate([0,1,0],q.rotation);return Math.abs(u.reduce((s,x,i)=>s+x*v[i],0))>.995};
 const note=(p,t)=>{if(!(p.note||'').includes(t))p.note=((p.note||'')+' '+t).trim()};
 for(const rim of parts.filter(p=>p.shape==='wheel_rim')){
  const matches=parts.filter(p=>p.shape==='grousers'&&sameCenter(p,rim)&&sameAxis(p,rim));
  if(matches.length===1&&!explicitEdit(rim.id,['size'])&&!explicitEdit(matches[0].id,['size'])){
   const p=matches[0],size=[rim.size[0]/.912,rim.size[1],rim.size[2]/.912];
   if(vector(size,.05,20)&&p.size.some((x,i)=>Math.abs(x-size[i])>1e-6)){
    p.size=size;note(p,'Conceptual tread envelope fitted to the rim, not measured.');changed.add('tread envelope');
   }
  }
  // Centered named axles should use the wheel axis unless alignment is itself an explicit proposed change.
  const axles=parts.filter(p=>p.shape==='cylinder'&&/^(?:central |wheel )?axle(?: shaft)?$/i.test(p.name.trim())&&sameCenter(p,rim));
  if(axles.length===1&&!explicitEdit(axles[0].id,['rotation','position'])&&!explicitEdit(rim.id,['rotation','position'])){
   const p=axles[0];if(!sameAxis(p,rim)&&!/misalign|bend|bent|offset|skew/i.test(p.note||'')){
    p.rotation=rim.rotation.slice();note(p,'Centered axle drawn on the shared wheel axis, not measured.');changed.add('axle axis');
   }
  }
 }
 for(const p of parts){
  // Illustrate one representative location for a reported physical feature if the
  // generator omitted the feature array. Never infer a feature from a normal/uncertain note.
  const n=p.note||'',neg=/\b(no|not|without|possible|suspected|may|might|potential|unconfirmed)\b/i.test(n);
  const reported=DAMAGE.has(p.shape)&&p.evidence!=='hypothetical'&&!neg&&((p.shape==='wheel_rim'&&/\bpunctur(?:e|es|ed)\b/i.test(n))||(p.shape==='grousers'&&/\b(?:bent|deformed)\b/i.test(n)));
  if(reported&&!('damage'in p)){
   p.damage=[3];note(p,'One representative damage sector shown; actual count and location are not measured.');changed.add('representative reported damage');
  }
 }
 if(changed.size)a.visualConventions=[...new Set([...(Array.isArray(a.visualConventions)?a.visualConventions:[]),...changed])];
 return a
}
function mount(container,a){
 if(!valid(a))throw Error('Invalid conceptual assembly');a=prepareVisualScene(a);unmount(container);container.replaceChildren();
 const el=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x},btn=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
 let issue=0,mode=a.steps.length?'issue':'assembly',explode=0,yaw=-35,pitch=25,zoom=1,selected=null,isolated=false,drag=null,hidden=false,labels=true,ghostHousing=true;
 const homePitch=a.parts.some(p=>p.shape==='wheel_rim')?42:25;pitch=homePitch;
 let playing=false,progress=0,raf=0,lastTick=0,lastPaint=0,playAll=true,rate=1;
 const STAGE_MS=8000,meshCache=new Map();
 container.classList.add('repair-studio');
 const heading=el('h3',a.title),warning=el('p','Conceptual 3D · illustrative proportions, no collision or stress validation. Verify with approved engineering procedures.'),canvas=el('canvas'),controls=el('div'),list=el('div'),info=el('div'),slider=el('input'),stageLabel=el('strong'),timeline=el('div'),modes=el('div');
 canvas.width=1000;canvas.height=650;canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive 3D diagnosis; drag to orbit, wheel to zoom.');canvas.style.cssText='width:100%;height:auto;background:#17272d;border-radius:10px;touch-action:none;cursor:grab;display:block';
 controls.className='row';modes.className='row';timeline.className='row';warning.className='small';if(a.visualConventions?.length)warning.textContent+=' Procedural visual conventions: '+a.visualConventions.join(', ')+'.';list.className='row';info.className='card';slider.type='range';slider.min=0;slider.max=100;slider.value=0;slider.setAttribute('aria-label','Explode assembly');slider.style.width='100%';
 const stop=()=>{playing=false;cancelAnimationFrame(raf);raf=0;lastTick=0};
 const switchMode=m=>{stop();mode=m;isolated=false;explode=0;slider.value=0;zoom=1;refresh()};
 const problem=btn('Show issue',()=>switchMode('issue')),fix=btn('Show proposed fix',()=>switchMode('fix')),compare=btn('Compare issue / fix',()=>switchMode('compare')),assembled=btn('Original assembly',()=>switchMode('assembly'));
 const choose=i=>{stop();progress=0;issue=i;mode='issue';selected=null;isolated=false;hidden=false;explode=0;slider.value=0;zoom=1;refresh()};
 const prev=btn('Previous issue',()=>choose(Math.max(0,issue-1))),next=btn('Next issue',()=>choose(Math.min(a.steps.length-1,issue+1)));
 const reset=btn('Reset view',()=>{yaw=-35;pitch=homePitch;zoom=1;explode=0;slider.value=0;selected=null;isolated=false;hidden=false;refresh()});
 const isolate=btn('Isolate part',()=>{if(selected){isolated=!isolated;zoom=1;refresh()}}),hyp=btn('Hide hypothetical',()=>{hidden=!hidden;refresh()});
 const exploded=btn('Fully exploded',()=>{explode=1;slider.value=100;zoom=1;refresh()}),fit=btn('Fit to view',()=>{zoom=1;refresh()}),labelToggle=btn('Hide part numbers',()=>{labels=!labels;refresh()}),ghost=btn('Solid housing',()=>{ghostHousing=!ghostHousing;refresh()});
 const download=btn('Export scene JSON',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)],{type:'application/json'}));const l=el('a');l.href=u;l.download='conceptual-assembly.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),500)});
 const present=on=>{container.classList.toggle('presenting',on);save.textContent=on?'Exit presentation':'Presentation mode';save.setAttribute('aria-pressed',String(on));if(on)container.scrollTop=0};
 const save=btn('Presentation mode',()=>present(!container.classList.contains('presenting')));
 save.className='primary';const exitOnEsc=e=>{if(e.key==='Escape'&&container.classList.contains('presenting')){e.preventDefault();present(false);save.focus()}};
 document.addEventListener('keydown',exitOnEsc);disposers.set(container,()=>{playing=false;cancelAnimationFrame(raf);document.removeEventListener('keydown',exitOnEsc);container.classList.remove('presenting')});
 const layout=el('div'),visual=el('div'),sidebar=el('div'),player=el('div'),transport=el('div'),phaseText=el('div'),seek=el('input'),agenda=el('div'),activePhase=el('span'),fullPlan=el('details');
 layout.className='repair-layout';visual.className='repair-visual';sidebar.className='repair-plan';player.className='repair-player';transport.className='row';phaseText.className='repair-phase';agenda.className='repair-agenda';
 heading.className='repair-title';stageLabel.className='repair-stage';stageLabel.setAttribute('aria-live','polite');
 seek.type='range';seek.min=0;seek.max=1000;seek.step=1;seek.value=0;seek.setAttribute('aria-label','Repair animation progress');
 const playback=btn('Play repair sequence',()=>{if(playing){stop();updatePlayer();return}if(!a.steps.length)return;
   if(mode!=='animation'||progress>=1){issue=0;progress=0;playAll=true}
   mode='animation';isolated=false;hidden=false;explode=0;slider.value=0;zoom=1;playing=true;refresh();raf=requestAnimationFrame(tick);
 });
 playback.className='primary repair-play';
 const replay=btn('Animate this step',()=>{if(!a.steps.length)return;stop();progress=0;playAll=false;mode='animation';isolated=false;hidden=false;explode=0;slider.value=0;zoom=1;playing=true;refresh();raf=requestAnimationFrame(tick)});
 const speed=btn('1× speed',()=>{rate=rate===1?1.5:rate===1.5?.75:1;speed.textContent=rate+'× speed'});
 const printPlan=btn('Export repair plan',()=>{const u=URL.createObjectURL(new Blob([planText(a)],{type:'text/plain;charset=utf-8'}));const l=el('a');l.href=u;l.download='engineering-repair-plan.txt';l.click();setTimeout(()=>URL.revokeObjectURL(u),500)});
 seek.oninput=()=>{if(!a.steps.length)return;stop();mode='animation';const absolute=Number(seek.value)/1000*a.steps.length;issue=Math.min(a.steps.length-1,Math.floor(absolute));progress=absolute-issue;isolated=false;hidden=false;explode=0;slider.value=0;refresh()};
 phaseText.append(activePhase);player.append(phaseText,seek,transport);transport.append(playback,replay,speed);
 modes.append(problem,fix,compare,assembled);controls.append(exploded,fit,reset,isolate,hyp,labelToggle,ghost,download);visual.append(stageLabel,timeline,modes,player,canvas,el('label','Exploded view'),slider,controls,list);const complete=el('div');complete.className='full-repair-plan';a.steps.forEach((_,i)=>{const d=diagnosis(a,i),section=el('section');section.append(el('h4',(i+1)+'. '+d.title),el('p',d.action));if(d.procedure?.length){const ol=el('ol');for(const action of d.procedure)ol.append(el('li',action));section.append(ol)}section.append(el('b','Verify'),el('p',d.verify));complete.append(section)});fullPlan.append(el('summary','Read all repair steps'),complete);sidebar.append(el('h3','Repair agenda'),agenda,info,fullPlan,printPlan);layout.append(visual,sidebar);const headbar=el('div');headbar.className='repair-headbar';headbar.append(heading,save);container.append(headbar,warning,layout);player.hidden=!a.steps.length;
 
 function updatePlayer(){
  const f=frameAt(a,issue,progress);
  activePhase.textContent=mode==='animation'?'Step '+(issue+1)+' of '+a.steps.length+' · '+f.label:'Ready · '+a.steps.length+' repair stage'+(a.steps.length===1?'':'s');
  seek.value=mode==='animation'?Math.round((issue+progress)/Math.max(1,a.steps.length)*1000):Math.round(issue/Math.max(1,a.steps.length)*1000);
  playback.textContent=playing?'Pause':mode==='animation'&&progress<1?'Resume sequence':'Play repair sequence';
  playback.setAttribute('aria-pressed',String(playing));
  const phase=mode==='animation'?f.phase:mode==='fix'?'verify':'inspect';
  info.dataset.phase=phase;info.dataset.mode=mode;
  info.querySelectorAll('[data-phase]').forEach(x=>x.classList.toggle('active-phase',x.dataset.phase===phase));
 }
 function tick(now){
  if(!playing||!container.isConnected){stop();return}
  if(!lastTick)lastTick=now;
  progress=Math.min(1,progress+(now-lastTick)*rate/STAGE_MS);lastTick=now;
  if(now-lastPaint>42||progress===1){lastPaint=now;updatePlayer();draw()}
  if(progress>=1){
    if(playAll&&issue<a.steps.length-1){issue++;progress=0;lastTick=now;selected=null;refresh()}
    else{stop();updatePlayer();return}
  }
  raf=requestAnimationFrame(tick)
 }
 const ctx=canvas.getContext('2d');let hit=[],faceHits=[];
 const camera=p=>rotate(p,[pitch,yaw,0]);
 function modelsFor(ps){
  return layoutParts(ps.filter(p=>(!isolated||selected===p.id)&&(!hidden||p.evidence!=='hypothetical')),isolated?0:explode).map(p=>{const key=p.shape+':'+(p.damage||[]).join(',');let m=cache[p.shape];if(p.damage?.length){if(!meshCache.has(key))meshCache.set(key,mesh(p.shape,p.damage));m=meshCache.get(key)}return {p,m,verts:m.v.map(v=>camera(rotate(v.map((x,k)=>x*p.size[k]),p.rotation).map((x,k)=>x+p.position[k])))}});
 }
 function wrap(text,width,limit){let lines=[],line='';for(const w of String(text).split(/\s+/)){const test=line?line+' '+w:w;if(ctx.measureText(test).width>width&&line){lines.push(line);line=w}else line=test}if(line)lines.push(line);if(lines.length>limit){lines=lines.slice(0,limit);let last=lines[limit-1];while(last.length&&ctx.measureText(last+'…').width>width)last=last.slice(0,-1);lines[limit-1]=last+'…'}return lines}
 function drawScene(models,shared,W,H,x0,kind,d,changed,phase){
  ctx.save();ctx.translate(x0,0);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();ctx.fillStyle='#17272d';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#2d4149';ctx.lineWidth=.7;for(let i=0;i<W;i+=50){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke()}for(let j=0;j<H;j+=50){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(W,j);ctx.stroke()}
  const active=!!d&&kind!=='assembly',isFix=kind==='fix'||(kind==='animation'&&phase==='verify'),targets=new Set(active?d.targets:[]),accent=isFix?(changed?'#62d9ac':'#efb45f'):(d&&d.evidence!=='suspected'?'#f28d86':'#efb45f');
  const captionH=active?142:32,availH=H-captionH-26;
  const fit=fitBounds(shared,W,availH,zoom),project=p=>[W/2+(p[0]-fit.cx)*fit.scale,captionH+availH/2-(p[1]-fit.cy)*fit.scale,p[2]];
  const faces=[],local=[];const palette=['#91b7c5','#bec8d2','#a0a9bc','#a1c2af','#b5b6a4','#9db8d1'];
  for(const {p,m,verts} of models){
   const color=targets.has(p.id)?accent:selected===p.id?'#e1ebf1':palette[a.parts.findIndex(x=>x.id===p.id)%palette.length],isHousing=ghostHousing&&!isolated&&/housing|casing|cover|enclosure|shell|gearbox body/i.test(p.name);
   for(const face of m.f){const points=face.map(i=>project(verts[i]));const z=points.reduce((s,x)=>s+x[2],0)/points.length;const [u,w,h]=face.map(i=>verts[i]),ab=w.map((x,k)=>x-u[k]),ac=h.map((x,k)=>x-u[k]),n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],light=.54+.46*Math.abs((n[0]*-.4+n[1]*.6+n[2]*.69)/(Math.hypot(...n)||1));faces.push({points,z,color,p,isHousing,light})}
   let point=camera(p.position);
   if(DAMAGE.has(p.shape)&&targets.has(p.id)){
    const ds=p.damage?.length?p.damage:stage(a,issue).find(q=>q.id===p.id)?.damage||[];
    const sectors=ds.length?ds:Array.from({length:24},(_,i)=>i);point=sectors.map(i=>{const t=(i+(p.shape==='wheel_rim'?1/3:0))*2*Math.PI/24;return camera(rotate([p.size[0]*.5*Math.cos(t),0,p.size[2]*.5*Math.sin(t)],p.rotation).map((x,k)=>x+p.position[k]))}).sort((a,b)=>b[2]-a[2])[0]
   }
   const c=project(point);local.push({id:p.id,x:c[0],y:c[1],z:c[2],name:p.name,color,num:a.parts.findIndex(x=>x.id===p.id)+1});
  }
  faces.sort((a,b)=>a.z-b.z);for(const f of faces){ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.globalAlpha=(f.isHousing?.13:.98)*(f.p.alpha??1);const raw=f.color.slice(1).match(/../g).map(x=>parseInt(x,16));ctx.fillStyle='rgb('+raw.map(x=>Math.round(x*f.light)).join(',')+')';ctx.fill();ctx.globalAlpha=(f.p.alpha??1);ctx.strokeStyle=f.isHousing?'#8da2ad':'rgba(24,38,44,.20)';ctx.lineWidth=f.isHousing?.7:.36;if(f.isHousing)ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;if(!f.isHousing)faceHits.push({...f,points:f.points.map(p=>[p[0]+x0,p[1],p[2]])})}
  if(labels){const used=[];const positions=[[0,-24],[24,-24],[-24,-24],[28,0],[-28,0],[0,24],[24,24],[-24,24],[0,-48],[48,0],[-48,0],[0,48]];const ranked=local.slice().sort((a,b)=>Number(targets.has(b.id))-Number(targets.has(a.id))||b.z-a.z);for(const h of ranked){if(targets.has(h.id))continue;const candidate=positions.map(([dx,dy])=>[h.x+dx,h.y+dy]).find(([x,y])=>x>=16&&x<=W-16&&y>=captionH+16&&y<=H-38&&used.every(([u,v])=>Math.hypot(u-x,v-y)>=29));if(!candidate)continue;const [x,y]=candidate;used.push(candidate);ctx.strokeStyle=h.color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=h.color;ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#17272d';ctx.fillText(String(h.num),x,y);ctx.textAlign='left';ctx.textBaseline='alphabetic';h.badge=[x,y]}}
  if(active){
   const marked=local.filter(h=>targets.has(h.id));const boxX=12,boxW=W-24,boxY=12,boxH=116;
   for(let j=0;j<marked.length;j++){const h=marked[j],x=boxX+boxW*(j+1)/(marked.length+1);ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,boxY+boxH);ctx.lineTo(x,boxY+boxH+9);ctx.lineTo(h.x,h.y);ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,8,0,Math.PI*2);ctx.fillStyle='#17272d';ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(h.x,h.y,3.5,0,Math.PI*2);ctx.fillStyle=accent;ctx.fill();if(kind==='animation'&&phase==='inspect'){ctx.globalAlpha=.5;ctx.beginPath();ctx.arc(h.x,h.y,12+4*Math.sin(progress*36),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}h.badge=[h.x,h.y]}
   ctx.fillStyle='#101c22';ctx.fillRect(boxX,boxY,boxW,boxH);ctx.strokeStyle=accent;ctx.strokeRect(boxX,boxY,boxW,boxH);
   ctx.fillStyle=accent;ctx.font='bold 13px system-ui';ctx.fillText(kind==='animation'&&phase==='verify'?'VERIFICATION REQUIRED • NOT PERFORMED':kind==='animation'&&phase==='intervention'?(operation(d)==='replace'?'ILLUSTRATIVE REPLACEMENT • NOT VERIFIED':changed?'PROPOSED MOTION • NOT VERIFIED':'INSPECTION • NO GEOMETRY CHANGE'):isFix?(changed?'PROPOSED FIX • NOT VERIFIED':'RECOMMENDED ACTION • NO GEOMETRY CHANGE'):(d.evidence==='reported'?'REPORTED ISSUE':d.evidence==='visible_anomaly'?'VISIBLE ANOMALY • UNVERIFIED':'SUSPECTED ISSUE'),boxX+10,boxY+19);
   ctx.font='bold 17px system-ui';ctx.fillStyle='#edf5f6';const titles=wrap(d.title,boxW-20,1);ctx.fillText(titles[0]||'',boxX+10,boxY+42);
   ctx.font='14px system-ui';ctx.fillStyle='#d6e5e9';const lines=wrap(kind==='animation'&&phase==='verify'?d.verify:isFix||kind==='animation'&&phase==='intervention'?d.action:d.problem,boxW-20,3);lines.forEach((l,i)=>ctx.fillText(l,boxX+10,boxY+64+i*17));
   if(!marked.length){ctx.fillStyle=accent;ctx.font='12px system-ui';ctx.fillText('No visible target in current view; show all parts.',boxX+10,H-34)}
  }else{ctx.fillStyle='#b8cdd5';ctx.font='bold 13px system-ui';ctx.fillText('ORIGINAL CONCEPTUAL ASSEMBLY',12,23)}
  for(const h of local)hit.push({...h,x:h.x+x0,badge:h.badge?[h.badge[0]+x0,h.badge[1]]:undefined});
  ctx.fillStyle='#b8cdd5';ctx.font='12px system-ui';ctx.fillText('Orbit • zoom • click part',12,H-12);ctx.restore()
 }
 function draw(){const W=canvas.width,H=canvas.height;hit=[];faceHits=[];ctx.clearRect(0,0,W,H);
  const s=states(a,issue),before=modelsFor(mode==='assembly'?a.parts:s.before),after=modelsFor(s.after),d=s.diagnostic,changed=!!d&&hasChange(s.before,s.after,d.targets),shared=[...before,...after].flatMap(x=>x.verts);
  if(mode==='compare'&&d){drawScene(before,shared,W/2,H,0,'issue',d,changed);drawScene(after,shared,W/2,H,W/2,'fix',d,changed);ctx.strokeStyle='#b8cdd5';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke()}
  else if(mode==='animation'&&d){const f=frameAt(a,issue,progress),motion=modelsFor(f.parts),peak=modelsFor(frameAt(a,issue,.5).parts);drawScene(motion,[...shared,...peak.flatMap(x=>x.verts)],W,H,0,'animation',d,changed,f.phase)}
  else if(mode==='fix'&&d)drawScene(after,shared,W,H,0,'fix',d,changed);
  else drawScene(before,mode==='assembly'?before.flatMap(x=>x.verts):shared,W,H,0,mode,d,changed)
 }
 function refresh(){
  const s=states(a,issue),d=s.diagnostic,changed=!!d&&hasChange(s.before,s.after,d.targets);
  [problem,fix,compare].forEach(b=>b.disabled=!d);[[problem,'issue'],[fix,'fix'],[compare,'compare'],[assembled,'assembly']].forEach(([b,m])=>b.setAttribute('aria-pressed',String(mode===m)));
  labelToggle.textContent=labels?'Hide part numbers':'Show part numbers';ghost.textContent=ghostHousing?'Solid housing':'Ghost housing';prev.disabled=issue===0;next.disabled=issue>=a.steps.length-1;isolate.disabled=!selected;isolate.textContent=isolated?'Show all':'Isolate part';hyp.textContent=hidden?'Show hypothetical':'Hide hypothetical';
  stageLabel.textContent=d?'Repair stage '+(issue+1)+' / '+a.steps.length+' · '+d.title:'Assembly only: no linked diagnosis provided.';
  timeline.replaceChildren();if(d){timeline.append(prev);a.steps.forEach((s,i)=>{const b=btn((i+1)+'. '+s.title,()=>choose(i));b.setAttribute('aria-pressed',String(issue===i));timeline.append(b)});timeline.append(next)}
  list.replaceChildren();for(const p of a.parts){const b=btn((a.parts.indexOf(p)+1)+'. '+p.name,()=>{selected=p.id;refresh()});b.setAttribute('aria-pressed',String(selected===p.id));list.append(b)}
  agenda.replaceChildren();a.steps.forEach((step,i)=>{const b=btn('',()=>choose(i));b.className='agenda-step';b.setAttribute('aria-pressed',String(issue===i));const num=el('span',String(i+1).padStart(2,'0')),text=el('span',step.title),kind=el('small',operation(step)==='inspect'?'Inspection':operation(step)==='replace'?'Conditional replacement':'Proposed correction');text.append(kind);b.append(num,text);agenda.append(b)});
  info.replaceChildren();if(d){
   const names=d.targets.map(id=>a.parts.find(p=>p.id===id)?.name).filter(Boolean).join(', ');
   const section=(phase,title)=>{const x=el('section');x.className='repair-section';x.dataset.phase=phase;x.append(el('h4',title));info.append(x);return x};
   const identify=section('inspect','01 · Identify the fault');identify.append(el('b','Affected components'),el('p',names||'No target supplied'),el('b','What may be wrong'),el('p',d.problem),el('b','Why it matters'),el('p',d.impact),el('small','Evidence: '+d.evidence.replaceAll('_',' ')));
   const action=section('intervention','02 · Proposed corrective action');action.append(el('p',d.action));
   if(d.procedure?.length){const ol=el('ol');for(const line of d.procedure)ol.append(el('li',line));action.append(ol)}
   const verify=section('verify','03 · Verification & acceptance');verify.append(el('p',d.verify));
   info.append(el('p',changed?'Geometry change illustrates a candidate correction, not a verified repair.':operation(d)==='replace'?'Conditional replacement motion only; geometry intentionally unchanged.':'Inspection or replacement advice only; geometry intentionally unchanged.'));
  }else info.append(el('p','Select a component to inspect its evidence.'));
  if(selected){const p=a.parts.find(x=>x.id===selected);info.append(el('b',p.name+' · '+p.evidence.replace('_',' ')),el('p',p.note||'No additional evidence.'))}
  if(a.partial)info.append(el('p','Partial plan: invalid stages were omitted. Additional verification is required.'));
  updatePlayer();draw()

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
{id:'receiver',name:'Receiver coil',shape:'ring',size:[3.1,.15,3.1],position:[.9,.78,0],rotation:[0,0,0],evidence:'hypothetical',note:'Hidden internal structure is assumed for the demonstration.'}],steps:[{title:'Inspect alignment',operation:'inspect',procedure:['Disconnect the charger if it overheats.','Check alignment, debris and approved charger compatibility.'],action:'Disconnect if overheating. Inspect placement, debris and approved charger compatibility.',verify:'Confirm whether the temperature rise correlates with misalignment under manufacturer-approved conditions.',targets:['coil','receiver'],edits:[]},{title:'Illustrate centered placement',operation:'adjust',procedure:['Place the watch centrally on the approved charger.','Arrange the conceptual coils concentrically; seek service if overheating persists.'],action:'Show the watch and receiver centered over the transmitter. This is a diagnostic hypothesis, not proof of a repair.',verify:'Compare temperature and input power only under safe authorized test conditions. Seek qualified service if excessive heat persists.',targets:['watch','receiver'],edits:[{id:'watch',position:[0,1.3,0]},{id:'receiver',position:[0,.78,0]}]}]};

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
 {title:'Axial gear offset',operation:'adjust',procedure:['Isolate the gearbox and obtain the assembly specification.','Measure face offset and seating; use approved adjustment procedure if required.','Inspect tooth contact before returning equipment to service.'],problem:'The driven gear is deliberately offset along its shaft in this synthetic case.',impact:'Reduced face overlap may concentrate tooth loading and increase wear.',evidence:'reported',targets:['gearB','gearA'],action:'Illustrate matching gear face positions; use approved shimming or seating procedure only after measuring.',verify:'Check face alignment, backlash and contact pattern against manufacturer tolerances.',edits:[{id:'gearB',position:[2,0,0]}]},
 {title:'Bearing condition',operation:'inspect',procedure:['Isolate the gearbox.','Inspect bearing play and lubricant condition against the approved specification.','Escalate confirmed wear to qualified maintenance.'],problem:'Noise and heating could indicate bearing wear or inadequate lubrication; neither is proven by a model.',impact:'Wear and poor lubrication can increase friction and vibration.',evidence:'suspected',targets:['bearingB'],action:'Inspect bearing condition and lubrication; replace only if inspection confirms damage.',verify:'Qualified technician checks play, vibration and lubricant specification after isolation.',edits:[]}
 ]},
 bearing:{title:'Bearing and shaft · synthetic seating benchmark',parts:[
 P('shaft','Shaft','cylinder',[1.25,9,1.25],[0,0,0],[0,0,90]),
 P('shoulder','Shaft shoulder','cylinder',[2.05,.7,2.05],[-1,0,0],[0,0,90]),
 P('bearing','Bearing envelope','bearing',[3,1.25,3],[.7,0,0],[0,0,90]),
 P('support','Support base','box',[4,.65,4],[.7,-2,0]),
 P('end','End washer','ring',[1.9,.25,1.9],[2.1,0,0],[0,0,90])
 ],steps:[
 {title:'Bearing not seated at shoulder',operation:'adjust',procedure:['Isolate and secure the assembly.','Inspect the shoulder and measure axial seating.','Use the specified installation procedure if corrective seating is authorized.'],problem:'A deliberately exaggerated axial gap is shown between the bearing and shoulder.',impact:'Incorrect axial seating can affect positioning, load transfer and service life.',evidence:'reported',targets:['bearing','shoulder'],action:'Illustrate seating the bearing inner ring against the shoulder; use the specified fit and approved assembly method.',verify:'Verify shoulder face contact, axial clearance/preload and fit from the actual design specification.',edits:[{id:'bearing',position:[-.025,0,0]}]},
 {title:'Suspected shaft runout',operation:'inspect',procedure:['Secure the shaft for authorized inspection.','Measure runout at the specified reference surface.','Compare measurements with drawing tolerances and obtain disposition.'],problem:'Runout cannot be diagnosed reliably from a static image.',impact:'Excessive runout can raise vibration and uneven bearing loads.',evidence:'suspected',targets:['shaft'],action:'Measure runout before deciding whether to realign or replace the shaft.',verify:'Use a suitable dial indicator and compare measured runout to drawing tolerances.',edits:[]}
 ]}
};

// Explicitly synthetic validation example: no uploaded-photo inference.
benchmarks.rover={title:'Rover wheel · synthetic damage and replacement benchmark',parts:[
 {...P('rim','Perforated metallic rim','wheel_rim',[9.4,3.5,9.4],[0,0,0]),damage:[1,3,5,8,19],note:'Illustrative puncture sectors; number and positions are not measured.'},
 {...P('tread','Chevron grousers','grousers',[10.3,3.5,10.3],[0,0,0]),damage:[2,3,4,7],note:'Illustrative bent grousers on the rim; not an exact rover wheel.'},
 P('hub','Spoked wheel hub','spoked_hub',[9,0.55,9],[0,.35,0]),
 P('axle','Axle','cylinder',[1.25,5.2,1.25],[0,1.55,0]),
 P('arm','Suspension arm','box',[6.3,.85,1.3],[-2.45,3.85,0],[0,0,7]),
 P('joint','Suspension joint','cylinder',[2.2,1.1,2.2],[0,3.75,0])
 ],steps:[
 {title:'Map punctures and bent tread',problem:'Open rim perforations and bent chevrons are deliberately modeled in this synthetic case.',impact:'Potential loss of structural integrity or traction; actual severity requires inspection.',evidence:'reported',targets:['rim','tread'],operation:'inspect',action:'Document the affected zones and review structural acceptability before choosing a repair.',procedure:['Isolate and secure the vehicle using approved procedures.','Record punctures, cracks and deformed grousers; inspect adjacent hub and mounting features.','Compare with approved damage limits and obtain engineering disposition.'],verify:'Confirm damage mapping and acceptance limits from the actual wheel drawing and approved inspection plan.',edits:[]},
 {title:'Illustrate replacement wheel shell',problem:'If damage exceeds approved limits, the wheel shell and attached grousers may need replacement.',impact:'Damaged shell and tread may compromise mobility; the proposed replacement is conditional.',evidence:'reported',targets:['rim','tread','hub'],operation:'replace',action:'Illustrate removing the damaged wheel structure and installing an undamaged approved assembly, if authorized.',procedure:['Obtain design authority approval and the correct replacement assembly.','Follow the approved replacement procedure using specified tooling and fasteners.','Inspect interfaces, mounting and adjacent suspension before return to service.'],verify:'Verify mounting, runout, clearance and wheel condition against the actual approved specifications.',edits:[{id:'rim',damage:[]},{id:'tread',damage:[]}]},
 {title:'Verify restored assembly',problem:'A new wheel silhouette cannot establish serviceability or fatigue life.',impact:'Incorrect seating or remaining suspension damage may still create risk.',evidence:'suspected',targets:['hub','axle','arm'],operation:'inspect',action:'Perform authorized acceptance checks; do not treat the animation as physical validation.',procedure:['Review the replacement inspection record.','Check alignment, clearances and motion using approved equipment.','Obtain qualified acceptance before service.'],verify:'Record actual inspection and acceptance results against the manufacturer criteria.',edits:[]}
 ]};
const api={valid,stage,mesh,mount,unmount,example,fitBounds,layoutParts,diagnosis,states,hasChange,frameAt,planText,prepareVisualScene,benchmarks};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AssemblyViewer=api;
})(typeof globalThis!=='undefined'?globalThis:this);
