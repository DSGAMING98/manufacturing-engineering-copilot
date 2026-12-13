'use strict';
const $=id=>document.getElementById(id);
let image=null,report=null,models=null,yaw=-.65,pitch=.55,zoom=1,objectUrl=null,wireframe=false,uploadRevision=0;
const sampleSketch={
 shaft:'<svg viewBox="0 0 420 210" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="210" fill="#fff"/><g stroke="#28464f" fill="none" stroke-width="2"><path d="M65 65 L190 65 L190 90 L355 90 L355 140 L190 140 L190 165 L65 165 Z"/><path d="M35 65 V165 M30 65 H45 M30 165 H45 M385 90 V140 M380 90 H395 M380 140 H395 M65 45 H190 M65 40 V50 M190 40 V50 M190 185 H355 M190 180 V190 M355 180 V190"/><path d="M200 65 L190 90" stroke="#b26c32"/></g><g font-size="14" fill="#28464f" font-family="monospace"><text x="8" y="115">40</text><text x="375" y="82">24</text><text x="108" y="35">45</text><text x="255" y="202">60</text><text x="205" y="60">R0</text><text x="65" y="20">STEPPED SHAFT / mm</text></g></svg>',
 shaft3:'<svg viewBox="0 0 540 300" xmlns="http://www.w3.org/2000/svg"><rect width="540" height="300" fill="#fff"/><g stroke="#28464f" fill="none" stroke-width="2"><path d="M65 111 H175 V90 H335 V105 H465 V175 H335 V190 H175 V169 H65 Z"/><path d="M45 140 H490" stroke-dasharray="7 4"/><path d="M65 65 H175 M65 58 V72 M175 58 V72 M175 48 H335 M175 41 V55 M335 41 V55 M335 65 H465 M335 58 V72 M465 58 V72"/><path d="M168 111 L135 205 M335 105 L376 205" stroke="#b26c32"/></g><g font-family="monospace" font-size="15" fill="#28464f"><text x="18" y="22">THREE-SECTION SHAFT / mm</text><text x="77" y="59">l1 = 40</text><text x="215" y="42">l2 = 60</text><text x="356" y="59">l3 = 40</text><text x="67" y="130">d1=20</text><text x="215" y="120">d2=30</text><text x="356" y="128">d3=25</text><text x="112" y="222">r = 0 mm</text><text x="332" y="222">r = 0 mm</text><text x="18" y="272">Material: EN8 steel</text></g></svg>',
 bracket:'<svg viewBox="0 0 420 210" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="210" fill="#fff"/><g stroke="#28464f" fill="none" stroke-width="2"><path d="M85 35 H107 V155 H320 V175 H85 Z"/><path d="M55 35 V175 M50 35 H65 M50 175 H65 M85 192 H320 M85 187 V197 M320 187 V197 M150 120 L107 155" stroke="#b26c32"/></g><g font-size="14" fill="#28464f" font-family="monospace"><text x="20" y="105">65</text><text x="195" y="205">75</text><text x="150" y="115">R0</text><text x="135" y="45">t=8 mm</text><text x="135" y="65">width=40 mm</text><text x="135" y="22">SOLID L BRACKET</text></g></svg>'
};
function clearResult(){$('quickReview').hidden=true;if(typeof stopWalk==='function')stopWalk();report=null;models=null;$('results').hidden=true;$('confirm').checked=false;$('error').textContent='';}
function renderFields(values={}){const spec=Engine.specs[$('kind').value]||{fields:[]};$('fields').replaceChildren();for(const [k,label] of spec.fields){const wrap=document.createElement('div'),lab=document.createElement('label'),input=document.createElement('input');lab.textContent=label+' (mm)';lab.htmlFor='dim-'+k;input.id='dim-'+k;input.type='number';input.step='any';input.min=['r','c','hc'].includes(k)?'0':'0.01';input.max='10000';input.value=values[k]??'';input.addEventListener('input',()=>{agentEvidence=null;$('confirm').disabled=false;$('analyze').disabled=false;clearResult();});wrap.append(lab,input);$('fields').append(wrap);}clearResult();}
function removeImage(){if(typeof resetAgent==='function')resetAgent();$('confirm').disabled=false;$('analyze').disabled=false;uploadRevision++;$('openDrawing').disabled=true;$('fileInfo').textContent='';if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;image=null;$('observed').hidden=true;$('observed').textContent='';}
function advancedSketch(kind){
 const s=AdvancedGeometry.specs[kind],p=s.sample,fields=s.fields;
 const x0=70,y0=170,scale=kind==='flange'?2.1:1.25,tx=x=>x0+x*scale,ty=r=>y0-r*scale;
 let points=[];
 if(kind==='flange'){const L=p.ft+p.l1+p.l2;points=[[0,p.fd/2],[p.ft,p.fd/2],[p.ft,p.d1/2],[p.ft+p.l1,p.d1/2],[p.ft+p.l1,p.d2/2],[L,p.d2/2],[L,p.b3/2],[p.bl1+p.bl2,p.b3/2],[p.bl1+p.bl2,p.b2/2],[p.bl1,p.b2/2],[p.bl1,p.b1/2],[0,p.b1/2]];}
 else{let x=0;points=[[0,0],[0,p.d1/2]];for(let i=1;i<=5;i++){x+=p['l'+i];points.push([x,p['d'+i]/2]);if(i<5)points.push([x,p['d'+(i+1)]/2]);}points.push([x,0]);}
 const poly=a=>a.map(([x,r])=>tx(x)+','+ty(r)).join(' ');
 const lower=points.map(([x,r])=>[x,-r]);
 const face=kind==='flange'?'<g transform="translate(470 170)" fill="none" stroke="#34495a" stroke-width="1.4"><circle r="65"/><circle r="48.75" stroke-dasharray="5 4"/><circle r="16.25"/>'+Array.from({length:4},(_,i)=>'<circle cx="'+(48.75*Math.cos(Math.PI*i/2))+'" cy="'+(48.75*Math.sin(Math.PI*i/2))+'" r="5.42"/>').join('')+'</g><text x="470" y="250" text-anchor="middle" font-size="12">FLANGE END VIEW</text>':'';
 const table=fields.map(([k],i)=>'<text x="'+(32+(i%3)*180)+'" y="'+(322+Math.floor(i/3)*22)+'" font-size="13">'+k+' = '+p[k]+' mm</text>').join('');
 const holeLines=kind==='flange'?[1,-1].map(sign=>'<rect x="'+tx(0)+'" y="'+ty(sign*p.pcd/2+p.hd/2)+'" width="'+p.ft*scale+'" height="'+p.hd*scale+'" fill="#fff" stroke="#34495a" stroke-width="1"/>').join(''):'';
 return '<svg viewBox="0 0 600 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dimensioned '+s.title+' example"><rect width="600" height="500" fill="#fff"/><g fill="#233844" font-family="monospace"><text x="28" y="30" font-size="17" font-weight="bold">'+s.title.toUpperCase()+'</text><text x="28" y="52" font-size="12">DIMENSIONED RESEARCH EXAMPLE / mm / EN8 steel</text><polygon points="'+poly(points)+'" fill="#e9edef" stroke="#34495a" stroke-width="1.5"/><polygon points="'+poly(lower)+'" fill="#e9edef" stroke="#34495a" stroke-width="1.5"/>'+holeLines+'<line x1="35" y1="170" x2="360" y2="170" stroke="#586d78" stroke-dasharray="7 4"/><text x="70" y="280" font-size="12">'+(kind==='flange'?'AXIAL SECTION / FOUR AXIAL BOLT HOLES':'SIDE PROFILE / SOLID')+'</text>'+face+'<line x1="28" y1="299" x2="570" y2="299" stroke="#9ba8ae"/>'+table+'</g></svg>';
}
function sample(kind){removeImage();$('image').value='';$('kind').value=kind;$('preview').innerHTML=(Object.hasOwn(AdvancedGeometry.specs,kind)?advancedSketch(kind):sampleSketch[kind])||'<div>Illustrative '+Engine.specs[kind].title+' example. Dimensions are loaded below.</div>';$('notes').value='';$('material').value='';$('load').value='';renderFields(Engine.specs[kind].sample);$('error').textContent='Illustrative example loaded. Confirm the dimensions to run the review.';}
$('sampleS').onclick=()=>sample('shaft');$('sampleB').onclick=()=>sample('bracket');$('sample3').onclick=()=>sample('shaft3');$('sampleSleeve').onclick=()=>sample('sleeve');$('kind').onchange=()=>{$('confirm').disabled=false;$('analyze').disabled=false;agentEvidence=null;renderFields();};
$('notes').oninput=clearResult;$('material').oninput=clearResult;$('load').oninput=clearResult;$('confirm').onchange=()=>{if(!$('confirm').checked)clearResult();};
async function loadDrawing(f){
  removeImage();renderFields();$('material').value='';$('load').value='';$('notes').value='';$('kind').value='other';renderFields();$('preview').textContent='No drawing selected.';
  if(!f)return;
  const current=uploadRevision;
  if(f.size>40*1024*1024||f.size===0){$('error').textContent='Choose a nonempty drawing image up to 40 MB.';return;}
  if(!(/^image\/(png|jpeg|webp|gif|bmp|x-ms-bmp)$/i.test(f.type)||/\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name||''))){$('error').textContent='Choose a PNG, JPEG, WebP, GIF or BMP image. PDF and HEIC are not supported.';return;}
  const url=URL.createObjectURL(f);const im=new Image();im.alt='Uploaded drawing';
  try{im.src=url;await im.decode();if(current!==uploadRevision){URL.revokeObjectURL(url);return;}if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>80000000)throw Error('Drawing exceeds 80 megapixels. Resize it first.');
    objectUrl=url;image=f;$('preview').replaceChildren(im);$('openDrawing').disabled=false;
    $('fileInfo').textContent=f.name+' • '+(f.size/1048576).toFixed(2)+' MB • '+im.naturalWidth+' × '+im.naturalHeight+' px • original kept locally';
    $('error').textContent='Drawing loaded. Reading labels locally…';$('ocrText').value='';readOCR();
  }catch(e){URL.revokeObjectURL(url);if(current===uploadRevision)$('error').textContent=e.message||'Cannot decode the selected image.';}
}
$('image').onchange=()=>loadDrawing($('image').files[0]);
$('clearDrawing').onclick=()=>{$('image').value='';loadDrawing(null)};
$('openDrawing').onclick=()=>{if(objectUrl)window.open(objectUrl,'_blank','noopener,noreferrer')};
for(const ev of ['dragenter','dragover'])$('preview').addEventListener(ev,e=>{e.preventDefault();$('preview').classList.add('dragging')});
for(const ev of ['dragleave','drop'])$('preview').addEventListener(ev,e=>{e.preventDefault();$('preview').classList.remove('dragging')});
$('preview').addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f){$('image').value='';loadDrawing(f)}});
document.addEventListener('paste',e=>{const f=[...(e.clipboardData?.items||[])].find(x=>x.kind==='file'&&x.type.startsWith('image/'))?.getAsFile();if(f){e.preventDefault();$('image').value='';loadDrawing(f)}});
async function prepareForVision(source){
  if(source.size<=2*1024*1024&&['image/png','image/jpeg','image/webp'].includes(source.type))return source;
  const url=URL.createObjectURL(source),im=new Image();
  try{im.src=url;await im.decode();let scale=Math.min(1,3200/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas'),ctx=c.getContext('2d');
    for(let tries=0;tries<7;tries++){c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);for(const quality of [.94,.85,.72]){const b=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality));if(b&&b.size<=1900000)return b;}scale*=.8;}
    throw Error('Unable to compress this image without exceeding the AI upload limit.');
  }finally{URL.revokeObjectURL(url)}
}
$('parseNotes').onclick=()=>{const spec=Engine.specs[$('kind').value];if(!spec){$('error').textContent='Choose a supported family first.';return;}let count=0;for(const [k] of spec.fields){const re=new RegExp('(?:^|[^a-zA-Z0-9_])'+k+'\\s*[:=]\\s*(\\d+(?:\\.\\d+)?)\\s*mm\\b','gi');const hits=[...$('notes').value.matchAll(re)].map(x=>Number(x[1]));if(hits.length&&hits.every(x=>x===hits[0])){$('dim-'+k).value=hits[0];count++;}}clearResult();$('error').textContent=count?'Filled '+count+' explicitly labeled mm values; confirm them before analysis.':'No unambiguous labeled mm values found.';};
let agentState={},providerReady=false,agentBusy=false,agentGeneration=0,walkStep=0,walkTimer=null,agentEvidence=null;
function bubble(text,who='agent'){const p=document.createElement('p');p.className=who==='user'?'user-message':'agent-message';p.textContent=text;$('agentChat').append(p);$('agentChat').scrollTop=$('agentChat').scrollHeight;}
function resetAgent(){ $('quickReview').hidden=true;agentGeneration++;agentState={};agentEvidence=null;$('agentChat').replaceChildren();bubble('New review. Upload a drawing or describe the engineering component.');$('agentStatus').textContent='';}
function handleAgent(result){
  agentState=result;agentEvidence=result;
  const messages=[result.message,...(result.observations||[]).map(x=>'Observed: '+x),...(result.uncertainties||[]).map(x=>'Uncertain: '+x),...(result.questions||[]).map(x=>'Question: '+x),...(result.findings||[]).map(x=>'Potential concern: '+x.title+' — '+x.risk+' | Next: '+x.action)].filter(Boolean);
  bubble(messages.join('\n\n')||'Review returned no usable information.');
  if(result.status==='unrelated'||result.status==='unclear'||result.status==='needs_input'){agentEvidence=null; $('kind').value='other';renderFields();$('confirm').disabled=true;$('analyze').disabled=true;$('agentStatus').textContent='No model created. Provide a clearer drawing or a new text description.';return;}
  $('confirm').disabled=false;$('analyze').disabled=false;
  if(result.status!=='unsupported_geometry'&&Object.hasOwn(Engine.specs,result.family)){ $('kind').value=result.family;renderFields(result.dimensions_mm||{});$('material').value=result.material||'';$('load').value=result.load||'';$('notes').value=(result.observations||[]).join('\n');if(result.status!=='ready_for_confirmation'){ $('confirm').disabled=true;$('analyze').disabled=true;$('agentStatus').textContent='Answer the targeted questions in the chat or edit dimensions under Advanced geometry.';}else{$('agentStatus').textContent='Review the extracted labels above, then generate your 3D model.';}}
  else{ $('kind').value='other';renderFields();$('material').value=result.material||'';$('load').value=result.load||'';$('notes').value=(result.observations||[]).join('\n');$('agentStatus').textContent='Engineering review only. No faithful 3D reconstruction is available for this component.';}
  displayQuick(result);
}
let ocrBusy=false,ocrLib=null;
function localReview(text,mode='local_text_rules'){
 const previous=['local_text_rules','local_ocr','vision_llm'].includes(agentState.mode)&&!['unrelated','unclear','needs_input'].includes(agentState.status)?agentState:{};
 const result=mode==='local_ocr'?Agent.local(Agent.normalizeOCR(text)):Agent.clarification(text,previous);result.mode=mode;handleAgent(result);
}
function displayQuick(result){
 $('quickReview').hidden=true;
 if(result.status==='ready_for_confirmation'&&Object.hasOwn(Engine.specs,result.family)){
   try{Engine.validate(result.family,result.dimensions_mm);}catch(e){bubble('Geometry clarification: '+e.message);$('manualEditor').open=true;return;}
   $('quickTitle').textContent=Engine.specs[result.family].title+' · review extracted labels';
   $('quickValues').replaceChildren();for(const [k,label] of Engine.specs[result.family].fields){const p=document.createElement('p');p.textContent=label+': '+result.dimensions_mm[k]+' mm';$('quickValues').append(p);}
   $('quickGenerate').textContent='Confirm labels & generate 3D →';$('quickReview').hidden=false;
 }else if(result.status==='unsupported_geometry'){
   $('quickTitle').textContent='Complex engineering review';$('quickValues').textContent='A faithful full 3D reconstruction is unavailable. Review potential concerns and missing specifications without fabricating geometry.';$('quickGenerate').textContent='View engineering analysis →';$('quickReview').hidden=false;
 }
}
function generateFromReview(){
 if(!agentState||agentState.status!=='ready_for_confirmation'||!Object.hasOwn(Engine.specs,agentState.family))return false;
 try{Engine.validate(agentState.family,agentState.dimensions_mm);}catch(e){$('agentStatus').textContent=e.message;return false;}
 agentGeneration++;$('confirm').checked=true;$('analyze').disabled=false;$('analyze').click();
 return !!report&&!!models;
}
$('quickGenerate').onclick=()=>{if(agentState.status==='ready_for_confirmation'){generateFromReview();return;}$('confirm').checked=true;$('analyze').click();};
$('drawingGenerate').onclick=()=>{
 const text=$('agentText').value.trim();
 if(text){agentGeneration++;bubble(text,'user');$('agentText').value='';localReview(text);}
 if(generateFromReview())return;
 if(agentState.status==='unsupported_geometry'){ $('agentStatus').textContent='This component is not supported for full 3D reconstruction. Select a supported isolated feature or provide a supported geometry description.';return;}
 $('agentStatus').textContent='Provide or correct the required component labels, then generate 3D analysis. No drawing dimensions will be invented.';
 $('agentText').focus();
};

function loadOCR(){
 if(window.Tesseract)return Promise.resolve(window.Tesseract);
 if(!ocrLib)ocrLib=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.crossOrigin='anonymous';s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR library unavailable'));s.onerror=()=>reject(Error('OCR engine could not be downloaded'));document.head.append(s);}).catch(e=>{ocrLib=null;throw e;});
 return ocrLib;
}
async function readOCR(){
 if(!image||ocrBusy)return;
 const source=image,revision=uploadRevision,generation=agentGeneration;ocrBusy=true;$('ocrRead').disabled=true;$('agentStatus').textContent='Reading labels locally (OCR engine may download on first use)…';let worker;
 try{const T=await loadOCR();worker=await T.createWorker('eng',1,{logger:m=>{if(revision===uploadRevision&&generation===agentGeneration)$('agentStatus').textContent='OCR: '+m.status+' '+(Number.isFinite(m.progress)?Math.round(m.progress*100)+'%':'');}});
 const prepared=await prepareForVision(source);const result=await worker.recognize(prepared);if(revision!==uploadRevision||generation!==agentGeneration)return;const raw=String(result.data.text||'').trim().slice(0,6000);
 $('ocrText').value=raw;$('ocrDetails').open=true;
 if(!raw){bubble('I could not read any reliable text labels. Please upload a clearer drawing or explain the engineering component in text. I cannot classify image contents with OCR alone.');$('agentStatus').textContent='No readable labels. No model generated.';return;}
 resetAgent();bubble('OCR extracted text. Handwriting and dimension recognition may contain errors; check the editable transcription.');localReview(raw,'local_ocr');
 if(agentState.status==='unrelated'||agentState.status==='unclear'){$('agentStatus').textContent='OCR alone cannot determine whether the image is unrelated. Upload a clearer drawing or describe it in text.';}
 }catch(e){if(revision===uploadRevision&&generation===agentGeneration){bubble('Local OCR could not complete: '+e.message+'. You can describe the component or try the complete 3D demo.');$('agentStatus').textContent='OCR unavailable; no image interpretation claimed.';}}finally{if(worker)await worker.terminate().catch(()=>{});ocrBusy=false;$('ocrRead').disabled=false;if(revision!==uploadRevision&&image)readOCR();}
}
$('ocrRead').onclick=readOCR;
$('ocrUse').onclick=()=>{resetAgent();const text=$('ocrText').value.trim();if(text){bubble(text,'user');localReview(text,'local_ocr');}};
$('agentSend').onclick=()=>{const text=$('agentText').value.trim();if(!text){if(image)readOCR();else $('agentStatus').textContent='Upload a drawing or describe it in text.';return;}bubble(text,'user');$('agentText').value='';agentGeneration++;localReview(text);};
$('agentLocal').onclick=()=>$('agentSend').click();
$('extract').onclick=async()=>{
 if(agentBusy)return;const source=image,text=$('agentText').value.trim(),key=$('token').value.trim();if(!source&&!text){$('aiStatus').textContent='Upload a drawing or describe it first.';return;}if(!key||!$('consent').checked){$('aiStatus').textContent='Enter your own API key and consent to external processing, or use free local review.';return;}
 agentBusy=true;$('extract').disabled=true;const revision=uploadRevision,generation=agentGeneration;$('aiStatus').textContent='Requesting external vision analysis…';
 try{const payload={text,context:null};if(source){const prepared=await prepareForVision(source);payload.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(prepared)});}
 const response=await fetch('/api/drawing',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw Error(result.error||'Vision request failed.');if(revision!==uploadRevision||generation!==agentGeneration)return;handleAgent(result);$('aiStatus').textContent='Vision analysis returned unverified observations. Check dimensions.';$('observed').hidden=false;$('observed').textContent=JSON.stringify(result,null,2);
 }catch(e){$('aiStatus').textContent=e.message;}finally{$('extract').disabled=false;agentBusy=false;}
};
function advancedDemo(kind){sample(kind);const spec=Engine.specs[kind],text=spec.title+'; '+Object.entries(spec.sample).map(([k,v])=>k+'='+v+' mm').join('; ')+'; material: EN8 steel';bubble('Complex built-in example with explicit dimensions.','user');localReview(text);$('confirm').checked=true;$('analyze').click();}
$('flangeDemo').onclick=()=>advancedDemo('flange');$('shaft5Demo').onclick=()=>advancedDemo('shaft5');
$('agentDemo').onclick=()=>{if(ocrBusy){$('agentStatus').textContent='The demo will replace the current upload.';}sample('shaft3');const text='three-section shaft; d1=20 mm; d2=30 mm; d3=25 mm; l1=40 mm; l2=60 mm; l3=40 mm; r=0 mm; material: EN8 steel';bubble('Built-in demonstration with explicitly specified dimensions.','user');localReview(text);$('confirm').checked=true;$('analyze').click();};
$('couplingDemo').onclick=()=>{resetAgent();$('image').value='';removeImage();$('preview').textContent='Universal coupling example: known labeled dimensions only; no image analysis claimed.';const text='universal coupling assembly; input and output shaft diameter 25 mm; cross diameter 20 mm; yoke width 60 mm; opening 30 mm; height 50 mm; base thickness 12 mm; fillet radius 6 mm; assembly span 135 mm; four 8 mm bolt holes; material: EN8';bubble('Built-in universal coupling drawing transcript.','user');localReview(text);$('confirm').checked=true;$('analyze').click();};
$('agentReset').onclick=()=>{resetAgent();$('confirm').disabled=false;$('analyze').disabled=false;$('image').value='';loadDrawing(null);$('agentText').value='';};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function render(canvas,m,corrected,annotations=[],focus=false){
 if(cutaway&&canvas.id==='walkCanvas'){const v=[],f=[],hot=[];for(let i=0;i<m.f.length;i++){let poly=m.f[i].map(j=>m.v[j]);const clipped=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],ia=a[2]<=0,ib=b[2]<=0;if(ia)clipped.push(a);if(ia!==ib){const t=-a[2]/(b[2]-a[2]);clipped.push(a.map((x,k)=>x+t*(b[k]-x)));}}if(clipped.length>=3){const start=v.length;v.push(...clipped);for(let j=1;j<clipped.length-1;j++){f.push([start,start+j,start+j+1]);hot.push(m.hot[i]);}}}if(f.length)m={v,f,hot};}
const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;const bg=ctx.createLinearGradient?.(0,0,0,H);if(bg&&typeof bg.addColorStop==='function'){bg.addColorStop(0,'#203847');bg.addColorStop(1,'#0d1c27');ctx.fillStyle=bg;}else ctx.fillStyle='#152b36';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#27404a';for(let i=0;i<W;i+=35){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,H);ctx.stroke();}for(let i=0;i<H;i+=35){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(W,i);ctx.stroke();}const min=[0,1,2].map(k=>Math.min(...m.v.map(v=>v[k]))),max=[0,1,2].map(k=>Math.max(...m.v.map(v=>v[k]))),center=focus&&annotations.length?annotations[0].point:min.map((v,i)=>(v+max[i])/2),span=focus&&annotations.length?Math.max(annotations[0].span*5,Math.hypot(...max.map((v,i)=>v-min[i]))*.17):Math.hypot(...max.map((v,i)=>v-min[i])),scale=Math.min(W,H)*.85/span*zoom;const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
const rotate=v=>{const [x,y,z]=sub(v,center),X=cy*x+sy*z,Z=-sy*x+cy*z;return [X,cx*y-sx*Z,sx*y+cx*Z];};const rotated=m.v.map(rotate);
const triangles=m.f.map((f,i)=>({f,i,z:f.reduce((s,j)=>s+rotated[j][2],0)/3})).sort((a,b)=>a.z-b.z);
for(const {f,i} of triangles){const a=rotated[f[0]],b=rotated[f[1]],c=rotated[f[2]],n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n)||1,light=.4+.6*Math.abs((n[0]*.2+n[1]*.45+n[2]*.87)/l);const col=m.hot[i]?(corrected?[74,184,164]:[219,150,69]):[164,187,196];ctx.fillStyle='rgb('+col.map(x=>Math.round(x*light)).join(',')+')';ctx.beginPath();f.forEach((j,k)=>{const v=rotated[j],x=W/2+v[0]*scale,y=H/2-v[1]*scale;k?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();if(!wireframe)ctx.fill();ctx.strokeStyle=wireframe?'rgba(190,220,225,.65)':'rgba(17,38,46,.15)';ctx.lineWidth=.55;ctx.stroke();}
for(let i=0;i<annotations.length;i++){const t=annotations[i],v=rotate(t.point),x=W/2+v[0]*scale,y=H/2-v[1]*scale;if(x<0||x>W||y<0||y>H)continue;const col=corrected?'#83e6cc':'#ffbe75',tx=i%2?W-185:18,ty=25+i*27;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx+70,ty+5);ctx.stroke();ctx.font='bold 14px system-ui';ctx.fillText(t.name,tx,ty);}ctx.fillStyle='#b8cbce';ctx.font='12px monospace';ctx.fillText((cutaway&&canvas.id==='walkCanvas'?'OPEN CUTAWAY / UNCAPPED':'GEOMETRY / mm')+'     •     NOT SIMULATION',15,H-15);}
let studioStages=[],studioMeshes=[],studioFocus=false,cutaway=false;
$('cutaway').onclick=()=>{cutaway=!cutaway;if(cutaway){yaw=0;pitch=0;zoom=1;}$('cutaway').setAttribute('aria-pressed',String(cutaway));$('cutaway').textContent=cutaway?'Close cutaway':'Open cutaway';draw()};
function buildStudio(){studioStages=CorrectionStudio.plan(report);studioMeshes=studioStages.map(s=>CorrectionStudio.mesh(s,report,Engine,GeometryExtras));walkStep=0;studioFocus=false;cutaway=false;$('cutaway').setAttribute('aria-pressed','false');$('cutaway').textContent='Open cutaway';report.walkthrough=studioStages;const rail=$('stageRail');rail.replaceChildren();studioStages.forEach((s,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+s.title;b.onclick=()=>{stopWalk();walkStep=i;studioFocus=false;draw()};rail.append(b)});}
function draw(){if(!models)return;render($('original'),models[0],false);render($('proposed'),models[1],report.changed);const s=studioStages[walkStep];if(!s)return;render($('walkCanvas'),studioMeshes[walkStep],s.mode==='edit',s.targets,studioFocus);$('walkCount').textContent='STEP '+(walkStep+1)+' / '+studioStages.length;$('walkTitle').textContent=s.title;$('walkDesc').textContent=s.why;$('walkAction').textContent=s.action;$('walkCheck').textContent=s.check;$('walkPrev').disabled=walkStep===0;$('walkNext').disabled=walkStep===studioStages.length-1;$('walkFocus').disabled=!s.targets.length;$('walkFocus').textContent=studioFocus?'Show whole model':'Focus region';Array.from($('stageRail').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===walkStep)));$('walkFacts').replaceChildren();for(const [label,value] of [...(s.params?[]:[['Transition A',s.left+' mm']]),...(report.family==='shaft3'||report.family==='sleeve'?[['Transition B',s.right+' mm']]:[]),...CorrectionStudio.facts(report,s)]){const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=value;row.append(a,b);$('walkFacts').append(row);}}
for(const id of ['original','proposed','walkCanvas']){let last=null;const c=$(id);c.onpointerdown=e=>{last=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId);};c.onpointermove=e=>{if(!last)return;yaw+=(e.clientX-last[0])*.012;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-last[1])*.012));last=[e.clientX,e.clientY];draw();};c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>last=null;c.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.4,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw();},{passive:false});}
$('left').onclick=()=>{yaw-=.3;draw()};$('right').onclick=()=>{yaw+=.3;draw()};$('resetView').onclick=()=>{yaw=-.65;pitch=.55;zoom=1;draw()};
function showFindings(){ $('context').textContent='Material: '+(report.material||'unknown')+' • Loads/supports: '+(report.load||'unknown')+' • '+report.scope+(report.notes?' • Drawing notes: '+report.notes:'');$('findings').replaceChildren();for(const f of report.findings){const a=document.createElement('article'),h=document.createElement('strong'),p=document.createElement('p'),q=document.createElement('p');h.textContent=f.title;p.textContent=f.risk;q.textContent='Next step: '+f.action;a.append(h,p,q);$('findings').append(a);}}
function stopWalk(){if(walkTimer){clearInterval(walkTimer);walkTimer=null;}$('walkPlay').textContent='Play walkthrough';}
function showComparison(){
  const table=document.createElement('table');table.className='comparison-table';const row=(values,tag='td')=>{const tr=document.createElement('tr');for(const value of values){const c=document.createElement(tag);c.textContent=value;tr.append(c)}return tr;};
  table.append(row(['Parameter','Original (mm)','Proposal (mm)'],'th'));for(const [k,label] of Engine.specs[report.family].fields){const tr=row([label,report.original[k],report.proposed[k]]);if(report.original[k]!==report.proposed[k])tr.className='changed';table.append(tr);}$('comparison').replaceChildren(table);
  const x=Engine.stats(models[0]),y=Engine.stats(models[1]);report.mesh_stats={original:x,proposed:y};$('meshStats').textContent='Approximate triangulated volume: '+x.mesh_volume_mm3.toFixed(1)+' → '+y.mesh_volume_mm3.toFixed(1)+' mm³. Mesh triangles: '+x.triangles+' / '+y.triangles+'. Not a manufacturing mass estimate.';$('candidate').value=report.proposed.r;
  $('delta').textContent=report.changed?'Illustrative transition: '+report.original.r+' → '+report.proposed.r+' mm':'No geometry change recommended automatically';draw();
}
$('analyze').onclick=()=>{try{if(!$('confirm').checked)throw Error('Confirm the geometry and dimensions before analysis.');walkStep=0;stopWalk();const kind=$('kind').value,material=$('material').value.trim(),load=$('load').value.trim(),notes=$('notes').value.trim();
  if(kind==='other'){models=null;report={family:'unsupported',material,load,notes,scope:'Notes-only completeness checklist. No geometry inferred and no design-specific risk conclusions.',findings:[{title:'Complex or unsupported geometry',risk:'A complete model cannot be established from the supported component templates.',action:'Obtain dimensioned orthographic and section views or native CAD; identify threads, keyways, holes, fits and interfaces.'},{title:'Engineering evidence required',risk:'Safety and failure mechanisms cannot be established from notes alone.',action:'Confirm materials, loads, tolerances, operating environment and inspection requirements with a qualified reviewer.'}]};$('geometryViews').hidden=true;$('delta').textContent='Notes-only engineering review';}
  else{const params=Object.fromEntries(Engine.specs[kind].fields.map(([k])=>[k,$('dim-'+k).value]));report={family:kind,units:'mm',material,load,notes,...Engine.review(kind,params,material,load),scope:'Geometric screening only; unvalidated correction. No physical simulation or safety approval.'};models=[Engine.mesh(kind,report.original),Engine.mesh(kind,report.proposed)];$('geometryViews').hidden=false;buildStudio();showComparison();}
  if(agentEvidence){report.agent={mode:agentEvidence.mode,status:agentEvidence.status,observations:agentEvidence.observations||[],uncertainties:agentEvidence.uncertainties||[],findings:agentEvidence.findings||[]};for(const f of agentEvidence.findings||[])report.findings.push({title:(agentEvidence.mode==='vision_llm'?'AI hypothesis: ':'Engineering screening: ')+f.title,risk:f.risk,action:f.action});}report.source={type:image?'uploaded_drawing_with_label_review':'text_or_builtin_example',filename:image?image.name:null,interpretation:agentEvidence?.mode||'manual_geometry',dimensions_confirmed:true};report.walkthrough=models?studioStages:[];showFindings();$('error').textContent='';$('candidateError').textContent='';$('results').hidden=false;$('results').scrollIntoView({behavior:'smooth'});
}catch(e){$('results').hidden=true;report=null;models=null;$('error').textContent=e.message;}};
$('applyCandidate').onclick=()=>{if(!report||!models)return;try{const p=Engine.validate(report.family,{...report.proposed,r:$('candidate').value});const m=Engine.mesh(report.family,p);report.proposed=p;report.changed=Object.keys(p).some(k=>p[k]!==report.original[k]);report.user_selected_candidate=true;models[1]=m;stopWalk();buildStudio();showComparison();$('candidateError').textContent='User-selected concept only. Not a validated recommendation.';}catch(e){$('candidateError').textContent=e.message;}};
$('front').onclick=()=>{yaw=0;pitch=0;draw()};$('top').onclick=()=>{yaw=0;pitch=Math.PI/2;draw()};$('zoomIn').onclick=()=>{zoom=Math.min(3,zoom*1.2);draw()};$('zoomOut').onclick=()=>{zoom=Math.max(.4,zoom/1.2);draw()};$('wire').onclick=()=>{wireframe=!wireframe;$('wire').setAttribute('aria-pressed',String(wireframe));draw()};$('print').onclick=()=>window.print();
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('download').onclick=()=>{if(report)download('drawing-review.json',JSON.stringify(report,null,2),'application/json')};
$('exportOriginal').onclick=()=>{if(models)download('original.obj',Engine.obj(models[0]),'text/plain')};$('exportProposed').onclick=()=>{if(models)download('proposed.obj',Engine.obj(models[1]),'text/plain')};
$('stlOriginal').onclick=()=>{if(models)download('original-mm.stl',Engine.stl(models[0]),'text/plain')};$('stlProposed').onclick=()=>{if(models)download('proposal-mm.stl',Engine.stl(models[1]),'text/plain')};
$('walkPrev').onclick=()=>{stopWalk();walkStep=Math.max(0,walkStep-1);studioFocus=false;draw()};$('walkNext').onclick=()=>{stopWalk();walkStep=Math.min(studioStages.length-1,walkStep+1);studioFocus=false;draw()};$('walkPlay').onclick=()=>{if(!models)return;if(walkTimer){stopWalk();return;}walkStep=0;studioFocus=false;draw();$('walkPlay').textContent='Pause walkthrough';walkTimer=setInterval(()=>{if(walkStep>=studioStages.length-1){stopWalk();return;}walkStep++;studioFocus=false;draw()},3500)};
$('walkFocus').onclick=()=>{studioFocus=!studioFocus;draw()};$('walkReset').onclick=()=>{studioFocus=false;yaw=-.65;pitch=.55;zoom=1;draw()};$('walkExport').onclick=()=>{if(models&&studioMeshes[walkStep])download('correction-stage-'+(walkStep+1)+'-mm.stl',Engine.stl(studioMeshes[walkStep]),'text/plain')};
renderFields();


/* One-time, user-confirmed handoff from the 4.0 conversation. */
(async function restoreCopilot4(){
 let raw;try{raw=sessionStorage.getItem('mfg4-handoff');sessionStorage.removeItem('mfg4-handoff')}catch(e){return}
 if(!raw)return;
 try{
 const d=JSON.parse(raw);
 if(!Object.hasOwn(Engine.specs,d.family))throw Error('Unsupported family');
 Engine.validate(d.family,d.dims);
 if(d.image){
  if(!/^data:image\/jpeg;base64,/.test(d.image))throw Error('Invalid transferred visual copy');
  const blob=await (await fetch(d.image)).blob();
  await loadDrawing(new File([blob],String(d.originalName||'drawing')+' (compressed copy).jpg',{type:'image/jpeg'}));
  agentGeneration++; // Discard OCR that began before the confirmed handoff.
  $('fileInfo').textContent+=' • compressed copy from Copilot 4.0';
 }
 $('kind').value=d.family;renderFields(d.dims);
 $('material').value=typeof d.material==='string'?d.material.slice(0,200):'';
 $('load').value=typeof d.load==='string'?d.load.slice(0,500):'';
 $('notes').value='User-confirmed dimensions transferred from engineering chat. AI interpretation is not a verified drawing reconstruction.';
 $('confirm').disabled=false;$('analyze').disabled=false;$('confirm').checked=true;$('analyze').click();
 $('agentStatus').textContent='Transferred user-confirmed dimensions. Review the geometry and independent verification requirements.';
 }catch(e){$('error').textContent='Could not restore Copilot 4.0 geometry: '+e.message}
})();
