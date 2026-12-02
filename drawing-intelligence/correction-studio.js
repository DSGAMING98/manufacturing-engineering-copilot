'use strict';
const CorrectionStudio = (function createStudio(){
 function plan(report){
  if(!report||!report.original||!report.proposed)return [];
  if(typeof AdvancedGeometry!=='undefined'&&Object.hasOwn(AdvancedGeometry.specs,report.family))return AdvancedGeometry.plan(report);
  const k=report.family,p=report.original,q=report.proposed,from=p.r,to=q.r,changed=from!==to,dual=k==="shaft3"||k==="sleeve",chamfer=k==="sleeve",term=chamfer?"45° chamfer":"fillet radius";
  const targets=k==="shaft3"?[{name:"Left shoulder",point:[p.l1,p.d1/2,0],span:Math.max((p.d2-p.d1)/2,from,to)},{name:"Right shoulder",point:[p.l1+p.l2,p.d3/2,0],span:Math.max((p.d2-p.d3)/2,from,to)}]:k==="sleeve"?[{name:"Left bore entrance",point:[0,p.id/2,0],span:Math.max((p.od-p.id)/2,from,to)},{name:"Right bore entrance",point:[p.length,p.id/2,0],span:Math.max((p.od-p.id)/2,from,to)}]:k==="shaft"?[{name:"Shoulder transition",point:[p.l1,p.d2/2,0],span:Math.max((p.d1-p.d2)/2,from,to)}]:[{name:"Inside corner",point:[p.t,p.t,0],span:Math.max(p.t,from,to)}];
  const stage=(title,why,action,check,left,right,active,mode)=>({title,why,action,check,left,right,active,mode,targets:active.map(i=>targets[i]),term});
  const all=targets.map((_,i)=>i),stages=[];
  stages.push(stage("Reconstruct the original design","Geometry is reconstructed from the supplied dimensions; hidden features are not inferred.","Inspect the solid mesh and drawing dimensions.","Check dimensions, units and component family.",from,from,[],"original"));
  stages.push(stage("Locate the potential failure region",report.findings[0]?.risk||"Review the transition.","Inspect the marked "+targets.map(t=>t.name.toLowerCase()).join(" and ")+". Amber identifies geometry, not measured stress.","Confirm operating loads and whether the marked features are functionally critical.",from,from,all,"risk"));
  if(changed){
   const half=Number(((from+to)/2).toPrecision(8));
   stages.push(stage("Introduce "+term+" at "+targets[0].name.toLowerCase(),chamfer?"A lead-in may assist assembly and reduce edge damage.":"A rounded transition may reduce local stress concentration.","Preview an intermediate "+term+" of "+half+" mm, then the full candidate in the next stage.","Check local clearance and tool access; this intermediate is only an illustration.",half,from,[0],"edit"));
   stages.push(stage("Complete "+targets[0].name.toLowerCase()+" correction","Apply the full candidate to the first region.","Set "+term+" to "+to+" mm"+(dual?"; leave the second region unchanged.":"."),"Compare the local transition to the original; verify geometry and mating clearance.",to,from,[0],"edit"));
   if(dual)stages.push(stage("Apply correction to "+targets[1].name.toLowerCase(),"The second transition has its own local geometry and needs independent review.","Keep the first modification and set the second "+term+" to "+to+" mm.","Check the second interface separately. Equal radii are a candidate, not an optimization.",to,to,[1],"edit"));
  }else stages.push(stage("Assess the existing transition","There is not enough evidence to justify a geometry change.","Retain the existing "+term+" of "+from+" mm; investigate actual loads and clearances.","Do not treat the existing design as approved.",from,from,all,"risk"));
  stages.push(stage("Compare the complete candidate","Preserve specified primary dimensions while reviewing local transitions.","Compare the original and final geometry; export the candidate mesh if useful.","Check unchanged overall dimensions, mesh topology and interface fit.",to,to,all,changed?"edit":"original"));
  stages.push(stage("Verification before manufacturing","Geometry alone cannot establish safety, fatigue life or factor of safety.","Obtain material condition, load cases, fits and tolerances; perform validated calculations or FEA and inspection.","No stress values, safety factor or certification have been inferred.",to,to,[],"verify"));
  return stages;
 }
 function mesh(stage,report,engine,extra){
  if(stage.params){const m=AdvancedGeometry.mesh(report.family,report.original,stage.params),tags=new Set(stage.targets.flatMap(t=>t.tags||[]));return {...m,hot:m.tags.map(t=>tags.has(t))};}
  const p={...report.original,r:stage.left};
  const m=(report.family==="shaft3"||report.family==="sleeve")?extra.mesh(report.family,p,{left:stage.left,right:stage.right}):engine.mesh(report.family,p);
  const hot=m.f.map((f,i)=>{
    if(!stage.targets.length)return false;
    const center=[0,1,2].map(k=>f.reduce((sum,j)=>sum+m.v[j][k],0)/3);
    return stage.targets.some(t=>report.family==="bracket"?Math.abs(center[0]-t.point[0])<=t.span*1.15&&Math.abs(center[1]-t.point[1])<=t.span*1.15:Math.abs(center[0]-t.point[0])<=t.span*1.05&&(report.family!=="sleeve"||Math.hypot(center[1],center[2])<=report.original.id/2+Math.max(stage.left,stage.right)+0.15));
  });
  return {...m,hot};
 }
 function facts(report,stage){
  if(stage.params)return AdvancedGeometry.facts(report,stage);
  const p=report.original,k=report.family,a=[];
  if(k==="shaft"||k==="shaft3"){const d=k==="shaft"?p.d2:Math.min(p.d1,p.d3),D=k==="shaft"?p.d1:p.d2;a.push(["Smallest diameter",d+" mm"],["Diameter ratio D/d",(D/d).toFixed(3)],["Nominal minimum section", (Math.PI*d*d/4).toFixed(2)+" mm²"],["Radius / smallest diameter",(stage.left/d).toFixed(4)]);}
  if(k==="bracket")a.push(["Wall thickness",p.t+" mm"],["Width",p.w+" mm"],["Radius / thickness",(stage.left/p.t).toFixed(3)]);
  if(k==="sleeve")a.push(["Radial wall",(p.od-p.id)/2+" mm"],["Bore diameter",p.id+" mm"],["Entrance chamfer A / B",stage.left+" / "+stage.right+" mm"]);
  return a;
 }
 return {plan,mesh,facts};
})();
if(typeof module!=='undefined')module.exports=CorrectionStudio;
