'use strict';
const GeometryExtras = (function extras(){
  const specs={
    shaft3:{title:"Three-section shaft",fields:[["d1","Left diameter"],["d2","Centre diameter"],["d3","Right diameter"],["l1","Left length"],["l2","Centre length"],["l3","Right length"],["r","Both shoulder radii"]],sample:{d1:20,d2:30,d3:25,l1:40,l2:60,l3:40,r:0}},
    sleeve:{title:"Plain cylindrical sleeve",fields:[["od","Outer diameter"],["id","Bore diameter"],["length","Axial length"],["r","Bore entrance chamfer (45° leg)"]],sample:{od:50,id:30,length:40,r:0}}
  };
  function validate(kind,p){
    const q={};for(const [k,label] of specs[kind].fields){const v=p[k];if((typeof v!=="number"&&typeof v!=="string")||String(v).trim()==="")throw Error(label+" is missing.");const n=Number(v);if(!Number.isFinite(n)||n>10000||n<(k==="r"?0:0.01))throw Error(label+" is out of range.");q[k]=n;}
    if(kind==="shaft3"&&(q.d2<=Math.max(q.d1,q.d3)||q.r>=Math.min((q.d2-q.d1)/2,(q.d2-q.d3)/2,q.l1,q.l3)))throw Error("Centre diameter must exceed both end diameters; radius must fit both shoulders and end lengths.");
    if(kind==="sleeve"&&(q.od<=q.id||q.r>=Math.min((q.od-q.id)/2,q.length/2)))throw Error("Outer diameter must exceed bore; chamfer must fit the wall and length.");
    return q;
  }
  function review(kind,input,material,load){
    const p=validate(kind,input),proposed={...p},findings=[];
    if(p.r===0){proposed.r=Number((kind==="shaft3"?Math.min((p.d2-p.d1)/2,(p.d2-p.d3)/2,p.l1,p.l3)/4:Math.min((p.od-p.id)/2,p.length/2)/5).toPrecision(6));
      findings.push(kind==="shaft3"?{title:"Sharp shaft shoulders",risk:"Both diameter transitions may concentrate stress under bending or torsion.",action:"Evaluate a common fillet radius at both shoulders; verify mating-part clearance, fatigue and actual loads."}:{title:"Square bore entrances",risk:"A sharp bore entrance may hinder alignment during assembly or damage mating surfaces; actual risk depends on fit and process.",action:"Evaluate a small 45° entrance chamfer at each end. Check required engagement length, bearing area, fit, deburring and wall thickness."});
    }else findings.push({title:"Existing transition specified",risk:"The suitability of the existing radius or chamfer cannot be inferred from dimensions alone.",action:"Verify interfaces, manufacturing limits, loads and tolerances. No automatic modification proposed."});
    if(!String(material||"").trim())findings.push({title:"Material unknown",risk:"Strength and fatigue resistance cannot be determined.",action:"Obtain material grade, condition and relevant mechanical properties."});
    if(!String(load||"").trim())findings.push({title:"Loading unknown",risk:"Stress and factor of safety cannot be calculated.",action:"Obtain loads, supports, cycles and operating environment."});
    findings.push({title:"Verification required",risk:"Geometry screening only; no safety certification or simulation.",action:"Verify dimensions, interfaces, tolerances, applicable standards and manufacturing process with an engineer."});
    return {original:p,proposed,findings,changed:p.r!==proposed.r};
  }
  function mesh(kind,input,transitionOverrides=null){
    const p=validate(kind,input),v=[],f=[],hot=[],n=64;
    const left=transitionOverrides?validate(kind,{...p,r:transitionOverrides.left}).r:p.r,right=transitionOverrides?validate(kind,{...p,r:transitionOverrides.right}).r:p.r;
    const face=(a,b,c,h=false)=>{f.push([a,b,c]);hot.push(h)};
    function rings(profile,closed){
      for(const [x,r] of profile)for(let i=0;i<n;i++){const angle=2*Math.PI*i/n;v.push([x,r*Math.cos(angle),r*Math.sin(angle)])}
      const count=profile.length;
      for(let j=0;j<(closed?count:count-1);j++)for(let i=0;i<n;i++){const next=(j+1)%count,a=j*n+i,b=j*n+(i+1)%n,c=next*n+(i+1)%n,d=next*n+i;const h=profile[j][2]===1||profile[next][2]===1;face(a,b,c,h);face(a,c,d,h)}
      if(!closed){const start=v.push([profile[0][0],0,0])-1,end=v.push([profile[count-1][0],0,0])-1,k=(count-1)*n;for(let i=0;i<n;i++){face(start,(i+1)%n,i);face(end,k+i,k+(i+1)%n)}}
    }
    if(kind==="shaft3"){
      const A=p.d1/2,B=p.d2/2,C=p.d3/2,X=p.l1,Y=X+p.l2,Z=Y+p.l3;
      const profile=[[0,A]];
      if(left){const R=left;profile.push([X-R,A,1]);for(let i=1;i<=16;i++){const t=-Math.PI/2+i*Math.PI/32;profile.push([X-R+R*Math.cos(t),A+R+R*Math.sin(t),1])}}
      else profile.push([X,A,1]);
      profile.push([X,B,1],[Y,B,1]);
      if(right){const R=right;profile.push([Y,C+R,1]);for(let i=1;i<=16;i++){const t=Math.PI+i*Math.PI/32;profile.push([Y+R+R*Math.cos(t),C+R+R*Math.sin(t),1])}}
      else profile.push([Y,C,1]);
      profile.push([Z,C]);rings(profile,false);
    }else{
      const A=p.od/2,B=p.id/2,L=p.length;
      const profile=[[0,A],[L,A],[L,B+right,1]];
      if(right)profile.push([L-right,B,1]);
      profile.push([left,B,1]);
      if(left)profile.push([0,B+left,1]);
      rings(profile,true);
    }
    return {v,f,hot};
  }
  function stl(m){let s="solid mfg_visualization_mm\n";for(const [i,j,k] of m.f){const a=m.v[i],b=m.v[j],c=m.v[k],u=b.map((x,n)=>x-a[n]),v=c.map((x,n)=>x-a[n]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;s+="facet normal "+n.map(x=>x/l).join(" ")+"\n outer loop\n"+[a,b,c].map(p=>"  vertex "+p.join(" ")).join("\n")+"\n endloop\nendfacet\n"}return s+"endsolid mfg_visualization_mm\n";}
  function stats(m){const bounds=[0,1,2].map(k=>Math.max(...m.v.map(v=>v[k]))-Math.min(...m.v.map(v=>v[k])));let vol=0;for(const [i,j,k] of m.f){const a=m.v[i],b=m.v[j],c=m.v[k];vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}return {bounds_mm:bounds,mesh_volume_mm3:Math.abs(vol),triangles:m.f.length};}
  return {specs,validate,review,mesh,stl,stats};
})();
if(typeof module!=='undefined')module.exports=GeometryExtras;
