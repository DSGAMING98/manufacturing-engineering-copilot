'use strict';
const AdvancedGeometry=(function advanced(){
 const specs={
 shaft5:{title:"Five-section solid shaft",fields:[...Array.from({length:5},(_,i)=>["d"+(i+1),"Section "+(i+1)+" diameter"]),...Array.from({length:5},(_,i)=>["l"+(i+1),"Section "+(i+1)+" length"]),["r","Common shoulder fillet radius"]],sample:{d1:32,d2:54,d3:42,d4:68,d5:36,l1:36,l2:48,l3:50,l4:42,l5:38,r:0}},
 flange:{title:"Four-bolt flanged stepped sleeve",fields:[["fd","Flange outside diameter"],["ft","Flange thickness"],["d1","Body outside diameter"],["l1","Body length (after flange)"],["d2","Nose outside diameter"],["l2","Nose length"],["b1","Front bore diameter"],["b2","Middle bore diameter"],["b3","Rear bore diameter"],["bl1","Front bore length"],["bl2","Middle bore length"],["pcd","Four-hole pitch circle diameter"],["hd","Bolt-hole diameter"],["r","External shoulder fillet radius"],["c","Bore entrance chamfer"],["hc","Bolt-hole entrance chamfer"]],sample:{fd:120,ft:14,d1:64,l1:58,d2:48,l2:38,b1:30,b2:38,b3:28,bl1:22,bl2:50,pcd:90,hd:10,r:0,c:0,hc:0}}
 };
 const N=96,TAU=Math.PI*2,fmt=x=>Number(x.toPrecision(7)),sum=a=>a.reduce((s,x)=>s+x,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function limits(k,p){
  if(k==="shaft5"){let d=Array.from({length:5},(_,i)=>p["d"+(i+1)]),l=Array.from({length:5},(_,i)=>p["l"+(i+1)]);return {r:Math.min(...l.map(x=>x/2),...d.slice(1).map((x,i)=>Math.abs(x-d[i])/2))};}
  const L=p.ft+p.l1+p.l2,wall=Math.min(p.d2/2-p.b3/2,p.fd/2-p.b1/2,p.d1/2-Math.max(p.b1,p.b2)/2),boltClear=Math.min((p.fd-p.pcd-p.hd)/2,(p.pcd-p.d1-p.hd)/2,p.pcd/2*Math.sin(Math.PI/8)-p.hd/2),rmax=Math.min((p.fd-p.d1)/2,(p.d1-p.d2)/2,p.l1/2,p.l2,(p.pcd-p.d1-p.hd)/2);
  return {r:rmax,c:Math.min(wall,p.bl1,(L-p.bl1-p.bl2),p.b1/4,p.b3/4),hc:Math.min(boltClear,p.ft/2,p.hd/3)};
 }
 function validate(k,input){
  if(!specs[k])throw Error("Unsupported advanced family.");
  const p={};for(const [key,label] of specs[k].fields){const v=input[key];if(v===null||v===undefined||String(v).trim()==="")throw Error(label+" is missing.");const n=Number(v);if(!Number.isFinite(n)||n>10000||n<(["r","c","hc"].includes(key)?0:.01))throw Error(label+" is invalid.");p[key]=n;}
  if(k==="shaft5"){if(Array.from({length:4},(_,i)=>p["d"+(i+1)]===p["d"+(i+2)]).some(Boolean))throw Error("Adjacent diameters must differ for the five-section shaft.");if(p.r>=limits(k,p).r)throw Error("Fillet exceeds the available shoulder or axial clearance.");return p;}
  const L=p.ft+p.l1+p.l2,fr=p.fd/2,body=p.d1/2,nose=p.d2/2,core=body+p.r,bc=p.pcd/2,h=p.hd/2+p.hc;
  if(!(fr>body&&body>nose))throw Error("Flange diameter must exceed body diameter, which must exceed nose diameter.");
  if(p.bl1+p.bl2>=L)throw Error("Bore segment lengths leave no rear bore.");
  if(p.b1===p.b2||p.b2===p.b3)throw Error("Adjacent bore diameters must differ for this stepped-bore family; use a plain sleeve for a uniform bore.");
  const outer=[[0,p.ft,fr],[p.ft,p.ft+p.l1,body],[p.ft+p.l1,L,nose]],inner=[[0,p.bl1,p.b1/2],[p.bl1,p.bl1+p.bl2,p.b2/2],[p.bl1+p.bl2,L,p.b3/2]];
  for(const [a,b,R] of outer)for(const [c,d,r] of inner)if(Math.min(b,d)>Math.max(a,c)&&R<=r)throw Error("Bore intersects the exterior. Check axial bore positions and wall thickness.");
  const lim=limits(k,p);for(const q of ["r","c","hc"])if(p[q]>0&&p[q]>=lim[q])throw Error(q+" exceeds available geometric clearance.");
  if(!(bc-h>core&&bc+h<fr&&h<bc*Math.sin(Math.PI/8)&&bc*Math.cos(Math.PI/8)>core))throw Error("Bolt holes or chamfers intersect the body, flange edge or adjacent sector; increase PCD/flange size or reduce hole/fillet dimensions.");
  if(p.b1/2+p.c>=core||p.b3/2+p.c>=nose||p.c>=p.bl1||p.c>=L-p.bl1-p.bl2||p.hc*2>=p.ft)throw Error("Entrance chamfer exceeds wall or axial clearance.");
  return p;
 }
 function review(k,input,material,load){
  const p=validate(k,input),q={...p},lim=limits(k,p),findings=[];
  if(k==="shaft5"){
   if(p.r===0){q.r=fmt(lim.r/4);findings.push({title:"Four abrupt diameter transitions",risk:"Each shoulder can concentrate stress under bending, axial loading or torque.",action:"Review each shoulder independently using a bounded candidate radius; verify fit and fatigue with actual loading."});}
   else findings.push({title:"Existing shoulder radii",risk:"Radius suitability is not established from geometry alone.",action:"Check fits, loading and fatigue."});
  }else{
   if(p.r===0){q.r=fmt(Math.min(lim.r/4,(p.pcd/2*Math.cos(Math.PI/8)-p.d1/2)/4));findings.push({title:"Flange root and body shoulder",risk:"Abrupt transitions can concentrate local stress and complicate machining.",action:"Evaluate separate external fillets while retaining bolt access and primary diameters."});}
   if(p.c===0){q.c=fmt(lim.c/5);findings.push({title:"Bore entrances",risk:"Sharp entrances may damage mating surfaces or impede insertion.",action:"Evaluate 45-degree lead-in chamfers; preserve engagement and bearing fits."});}
   if(p.hc===0){q.hc=fmt(Math.min(lim.hc/5,(p.pcd-p.d1-p.hd)/2-q.r>0?((p.pcd-p.d1-p.hd)/2-q.r)/5:0));findings.push({title:"Bolt-hole entrance edges",risk:"Sharp hole edges may leave burrs or affect assembly.",action:"Evaluate a small edge break; verify fastener seating and minimum ligament."});}
   // Candidate must remain valid even when multiple edits interact.
   try{validate(k,q)}catch{q.r=p.r;q.c=p.c;q.hc=p.hc;findings.push({title:"Interacting feature constraints",risk:"Automatic candidate violates combined geometry constraints.",action:"Retain original dimensions and review features independently."});}
   findings.push({title:"Stepped bore and flange ligament",risk:"Internal shoulders and remaining material around holes require actual load, fit and manufacturing review.",action:"Check bore tolerances, hole pitch, washer seating, clamp load, minimum wall and internal shoulder tooling."});
  }
  if(!String(material||"").trim())findings.push({title:"Material condition unknown",risk:"Strength and fatigue resistance cannot be determined.",action:"Obtain material grade, heat treatment and mechanical properties."});
  if(!String(load||"").trim())findings.push({title:"Operating loads unknown",risk:"Stress and safety factor cannot be calculated.",action:"Obtain torque, forces, supports and duty cycle."});
  findings.push({title:"Independent verification",risk:"Geometry review is not structural simulation or manufacturing approval.",action:"Verify tolerances, interfaces, machining, fatigue and physical analysis."});
  return {original:p,proposed:q,findings,changed:Object.keys(p).some(a=>p[a]!==q[a])};
 }
 function mesh(k,input,overrides={}){
  const p=validate(k,input),v=[],f=[],hot=[],tags=[],index=new Map();
  const vertex=(x,y,z)=>{const key=[x,y,z].map(n=>Math.round(n*1e8)).join(",");if(index.has(key))return index.get(key);const i=v.length;index.set(key,i);v.push([x,y,z]);return i;};
  const face=(a,b,c,tag="body",reverse=false)=>{if(a===b||b===c||a===c)throw Error("Degenerate face.");f.push(reverse?[a,c,b]:[a,b,c]);tags.push(tag);hot.push(false);};
  const ring=(x,r)=>Array.from({length:N},(_,i)=>vertex(x,r*Math.cos(TAU*i/N),r*Math.sin(TAU*i/N)));
  function join(a,b,tag){if(a.length!==b.length)throw Error("Ring mismatch");for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face(a[i],a[j],b[j],tag);face(a[i],b[j],b[i],tag);}}
  function profile(points){let prev=null;for(const [x,r,tag] of points){const cur=ring(x,r);if(prev)join(prev,cur,tag||"body");prev=cur;}}
  function shoulder(points,x,a,b,r,tag){
   if(!r){points.push([x,a,tag],[x,b,tag]);return;}
   if(a<b){points.push([x-r,a,tag]);for(let i=1;i<=16;i++){let t=-Math.PI/2+i*Math.PI/32;points.push([x-r+r*Math.cos(t),a+r+r*Math.sin(t),tag]);}points.push([x,b,tag]);}
   else{points.push([x,a,tag],[x,b+r,tag]);for(let i=1;i<=16;i++){let t=Math.PI+i*Math.PI/32;points.push([x+r+r*Math.cos(t),b+r+r*Math.sin(t),tag]);}}
  }
  if(k==="shaft5"){
   const d=Array.from({length:5},(_,i)=>p["d"+(i+1)]/2),l=Array.from({length:5},(_,i)=>p["l"+(i+1)]),radii=overrides.radii||Array(4).fill(p.r),pts=[[0,d[0]]];let x=0;
   if(radii.length!==4||radii.some(r=>!Number.isFinite(r)||r<0||r>=limits(k,p).r))throw Error("Invalid stage radii.");
   for(let j=0;j<4;j++){x+=l[j];shoulder(pts,x,d[j],d[j+1],radii[j],"shoulder"+j);}
   pts.push([sum(l),d[4],"body"]);profile(pts);
   const a=ring(0,d[0]),b=ring(sum(l),d[4]),start=vertex(0,0,0),end=vertex(sum(l),0,0);
   for(let i=0;i<N;i++){const j=(i+1)%N;face(start,a[j],a[i],"end");face(end,b[i],b[j],"end");}
  }else{
   const r=overrides.radii||[p.r,p.r],c=overrides.chamfers||[p.c,p.c],h=overrides.boltChamfer??p.hc;
   validate(k,{...p,r:Math.max(...r),c:Math.max(...c),hc:h});
   const L=p.ft+p.l1+p.l2,fr=p.fd/2,body=p.d1/2,nose=p.d2/2,core=body+r[0],bc=p.pcd/2,hr=p.hd/2;
   const out=[[p.ft,core,"root"]];
   if(r[0])for(let i=1;i<=16;i++){const t=Math.PI+i*Math.PI/32;out.push([p.ft+r[0]+r[0]*Math.cos(t),body+r[0]+r[0]*Math.sin(t),"root"]);}
   shoulder(out,p.ft+p.l1,body,nose,r[1],"nose");out.push([L,nose,"body"]);profile(out);
   // Outer flange cylinder and bore, oriented from rear toward front.
   profile([[0,fr],[p.ft,fr,"flange"]]);
   const inner=[[L,p.b3/2+c[1],"boreRear"]];
   if(c[1])inner.push([L-c[1],p.b3/2,"boreRear"]);
   inner.push([p.bl1+p.bl2,p.b3/2,"bore"],[p.bl1+p.bl2,p.b2/2,"boreStep"],[p.bl1,p.b2/2,"bore"],[p.bl1,p.b1/2,"boreStep"]);
   if(c[0])inner.push([c[0],p.b1/2,"bore"],[0,p.b1/2+c[0],"boreFront"]);else inner.push([0,p.b1/2,"boreFront"]);
   profile(inner);
   join(ring(L,nose),ring(L,p.b3/2+c[1]),"rearFace");
   join(ring(0,p.b1/2+c[0]),ring(0,core),"frontFace");
   // Each bolt occupies a nonoverlapping annular sector. Use a shared polar
   // boundary on both faces and a radial mapping onto the exact hole circle.
   const half=N/16,quarter=N/4,frontOuter=ring(0,fr),frontInner=ring(0,core),rearOuter=ring(p.ft,fr),rearInner=ring(p.ft,core),idx=i=>(i+N)%N;
   for(let s=0;s<4;s++){
    const center=s*quarter,theta=TAU*center/N,cy=bc*Math.cos(theta),cz=bc*Math.sin(theta),start=center-half,end=center+half;
    const angles=[];for(let i=start;i<=end;i++)angles.push([idx(i),true]);for(let i=end;i>=start;i--)angles.push([idx(i),false]);
    const boundary=angles.map(([i,outer])=>{const R=outer?fr:core;return [R*Math.cos(TAU*i/N),R*Math.sin(TAU*i/N)]});
    const rays=boundary.map(([y,z])=>Math.atan2(z-cz,y-cy));
    let total=0;for(let i=0;i<rays.length;i++){let delta=(rays[(i+1)%rays.length]-rays[i]+TAU)%TAU;if(delta<=1e-8||delta>=Math.PI)throw Error("Bolt-sector triangulation is invalid for this geometry.");total+=delta;}if(Math.abs(total-TAU)>1e-6)throw Error("Bolt-sector angular coverage failed.");
    const holeRing=(x,R)=>rays.map(t=>vertex(x,cy+R*Math.cos(t),cz+R*Math.sin(t)));
    const front=holeRing(0,hr+h),rear=holeRing(p.ft,hr+h);
    const patch=(x,oo,ii,hh,rev)=>{const bb=angles.map(([i,o])=>o?oo[i]:ii[i]);for(let j=0;j<bb.length;j++){let m=(j+1)%bb.length;face(bb[j],bb[m],hh[m],"bolt"+s,rev);face(bb[j],hh[m],hh[j],"bolt"+s,rev);}};
    patch(0,frontOuter,frontInner,front,true);patch(p.ft,rearOuter,rearInner,rear,false);
    if(h){const a=holeRing(h,hr),b=holeRing(p.ft-h,hr);join(rear,b,"boltEdge"+s);join(b,a,"boltWall"+s);join(a,front,"boltEdge"+s);}else join(rear,front,"boltWall"+s);
    for(let i=end;i<center+quarter-half;i++){let a=idx(i),b=idx(i+1);face(frontOuter[a],frontInner[b],frontOuter[b],"flangeFace");face(frontOuter[a],frontInner[a],frontInner[b],"flangeFace");face(rearOuter[a],rearOuter[b],rearInner[b],"flangeFace");face(rearOuter[a],rearInner[b],rearInner[a],"flangeFace");}
   }
  }
  return {v,f,hot,tags};
 }
 function plan(report){
  const k=report.family,p=report.original,q=report.proposed;
  const state=k==="shaft5"?{radii:Array(4).fill(p.r)}:{radii:[p.r,p.r],chamfers:[p.c,p.c],boltChamfer:p.hc},copy=()=>JSON.parse(JSON.stringify(state));
  const targets=k==="shaft5"?Array.from({length:4},(_,i)=>({name:"Shoulder "+(i+1),point:[sum(Array.from({length:i+1},(_,j)=>p["l"+(j+1)])),Math.min(p["d"+(i+1)],p["d"+(i+2)])/2,0],span:Math.max(Math.abs(p["d"+(i+1)]-p["d"+(i+2)])/2,p.r,q.r),tags:["shoulder"+i]})):[
  {name:"Flange root",point:[p.ft,p.d1/2,0],span:Math.max(p.d1/4,q.r),tags:["root"]},{name:"Body shoulder",point:[p.ft+p.l1,p.d2/2,0],span:Math.max((p.d1-p.d2)/2,q.r),tags:["nose"]},{name:"Front bore entrance",point:[0,p.b1/2,0],span:p.b1/3,tags:["boreFront","frontFace"]},{name:"Rear bore entrance",point:[p.ft+p.l1+p.l2,p.b3/2,0],span:p.b3/3,tags:["boreRear","rearFace"]},{name:"Four bolt-hole edges",point:[0,p.pcd/2,0],span:p.hd*2,tags:Array.from({length:4},(_,i)=>["bolt"+i,"boltEdge"+i]).flat()}];
  const a=[],push=(title,why,action,check,mode,t=[])=>a.push({title,why,action,check,mode,targets:t,params:copy(),left:state.radii[0],right:state.radii[1]});
  push("Reconstruct the complete component","Original dimensions and features are explicit.","Inspect full 3D geometry; rotate and use cutaway for bore details.","Confirm all drawing dimensions and feature positions.","original");
  push("Map engineering review regions","Feature geometry identifies potential local concerns, not measured stress.","Inspect highlighted shoulders and, where applicable, bore entrances and bolt openings.","Confirm loads, fits and manufacturing process.","risk",targets);
  const edit=(target,old,next,apply,term)=>{if(old===next)return;apply(next);push("Correct "+target.name.toLowerCase(),"A bounded geometric candidate addresses the local feature.","Change "+term+" from "+old+" to "+next+" mm while retaining other specified dimensions.","Verify interface clearance, tooling and actual service conditions.","edit",[target]);};
  if(k==="shaft5"){for(let i=0;i<4;i++)edit(targets[i],p.r,q.r,x=>state.radii[i]=x,"fillet radius");}
  else{for(let i=0;i<2;i++)edit(targets[i],p.r,q.r,x=>state.radii[i]=x,"external fillet");for(let i=0;i<2;i++)edit(targets[i+2],p.c,q.c,x=>state.chamfers[i]=x,"45-degree bore chamfer");edit(targets[4],p.hc,q.hc,x=>state.boltChamfer=x,"bolt-hole chamfer");}
  push("Compare final candidate","Every displayed feature modification has a regenerated mesh.","Compare original and final geometry and export individual stages.","Check critical dimensions, wall thickness, bolt seating and tolerances.",report.changed?"edit":"original",targets);
  push("Verification before manufacturing","Geometric changes do not prove physical safety.","Obtain load cases, material properties, fits and validated calculations or FEA.","No stress or fatigue life is inferred.","verify");
  return a;
 }
 function facts(report,stage){const p=report.original,k=report.family,s=stage.params;if(k==="shaft5")return [["Overall length",sum(Array.from({length:5},(_,i)=>p["l"+(i+1)]))+" mm"],["Four shoulder radii",s.radii.join(" / ")+" mm"],["Minimum nominal area",(Math.PI*Math.min(...Array.from({length:5},(_,i)=>p["d"+(i+1)]))**2/4).toFixed(2)+" mm²"]];return [["Overall length",(p.ft+p.l1+p.l2)+" mm"],["Four bolt openings",p.hd+" mm on PCD "+p.pcd+" mm"],["External fillets",s.radii.join(" / ")+" mm"],["Bore entrance chamfers",s.chamfers.join(" / ")+" mm"],["Bolt edge chamfer",s.boltChamfer+" mm"],["Outer ligament",(p.fd/2-p.pcd/2-p.hd/2-s.boltChamfer).toFixed(2)+" mm"],["Inner ligament",(p.pcd/2-p.d1/2-s.radii[0]-p.hd/2-s.boltChamfer).toFixed(2)+" mm"]];}
 return {specs,validate,review,mesh,plan,facts};
})();
if(typeof module!=='undefined')module.exports=AdvancedGeometry;
