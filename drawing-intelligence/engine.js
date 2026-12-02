'use strict';
const Engine = (function createEngine(){
  const extras = typeof GeometryExtras !== 'undefined' ? GeometryExtras : require('./geometry-extras.js');
  const advanced = typeof AdvancedGeometry !== 'undefined' ? AdvancedGeometry : require('./advanced-geometry.js');
  const specs={...advanced.specs,
    ...extras.specs,
    shaft:{title:"Stepped shaft",fields:[["d1","Large diameter"],["d2","Small diameter"],["l1","Large section length"],["l2","Small section length"],["r","Shoulder fillet radius"]],sample:{d1:40,d2:24,l1:45,l2:60,r:0}},
    bracket:{title:"Solid L bracket",fields:[["a","Base leg length"],["b","Vertical leg height"],["w","Width"],["t","Wall thickness"],["r","Inside corner radius"]],sample:{a:75,b:65,w:40,t:8,r:0}}
  };
  function validate(kind,p){
    if(Object.hasOwn(advanced.specs,kind))return advanced.validate(kind,p);
    if(Object.hasOwn(extras.specs,kind))return extras.validate(kind,p);
    if(!Object.hasOwn(specs,kind))throw Error("Unsupported geometry. Choose a stepped shaft or solid L bracket.");
    const q={};for(const [key,label] of specs[kind].fields){const val=p[key];if((typeof val!=="string"&&typeof val!=="number")||String(val).trim()==="")throw Error(label+" is missing.");const n=Number(val);if(!Number.isFinite(n)||n>10000||n<(key==="r"?0:0.01))throw Error(label+" must be a valid millimetre value (positive except radius).");q[key]=n;}
    if(kind==="shaft"&&(q.d1<=q.d2||q.r>=Math.min((q.d1-q.d2)/2,q.l2)))throw Error("Large diameter must exceed small diameter; radius must be smaller than the shoulder step and small-section length.");
    if(kind==="bracket"&&(q.a<=q.t||q.b<=q.t||q.r>=Math.min(q.a-q.t,q.b-q.t)))throw Error("Both legs must exceed thickness; radius must fit within both legs.");
    return q;
  }
  function review(kind,input,material,load){
    if(Object.hasOwn(advanced.specs,kind))return advanced.review(kind,input,material,load);
    if(Object.hasOwn(extras.specs,kind))return extras.review(kind,input,material,load);
    const p=validate(kind,input), findings=[], proposed={...p};
    if(p.r===0){
      const radius=kind==="shaft"?Math.min((p.d1-p.d2)/2,p.l2)/4:Math.min(p.t/2,(p.a-p.t)/4,(p.b-p.t)/4);
      proposed.r=Number(radius.toPrecision(6));
      findings.push({title:kind==="shaft"?"Abrupt shoulder transition":"Sharp internal corner",risk:"Potential stress concentration under load; fatigue or local yielding may be relevant depending on the application.",action:"Evaluate a rounded transition. The displayed radius is an illustrative geometry candidate, not a calculated optimum. Verify fit, loads, material, tooling and stress before adoption."});
    }else findings.push({title:"Existing radius specified",risk:"Radius adequacy cannot be established from geometry alone.",action:"Check application-specific loading, material properties, clearance and fatigue. No automatic geometry change proposed."});
    if(!String(material||"").trim())findings.push({title:"Material unknown",risk:"Strength and fatigue resistance cannot be determined.",action:"Obtain material grade, condition and relevant mechanical properties."});
    if(!String(load||"").trim())findings.push({title:"Loading unknown",risk:"Stress and factor of safety cannot be calculated.",action:"Obtain loads, support conditions, cycles and operating environment."});
    findings.push({title:"Verification required",risk:"This is a geometric screening, not a safety certification or physical simulation.",action:"Review interfaces, dimensions, tolerances, applicable standards and manufacturing constraints; perform independent calculations or validated FEA."});
    return {original:p,proposed,findings,changed:proposed.r!==p.r};
  }
  function mesh(kind,input){
    if(Object.hasOwn(advanced.specs,kind))return advanced.mesh(kind,input);
    if(Object.hasOwn(extras.specs,kind))return extras.mesh(kind,input);
    const p=validate(kind,input), v=[],f=[],hot=[];
    const face=(a,b,c,h=false)=>{f.push([a,b,c]);hot.push(h)};
    if(kind==="shaft"){
      const R=p.d1/2,s=p.d2/2, L=p.l1, end=L+p.l2, n=48, profile=[[0,R],[L,R]];
      if(p.r>0){const r=p.r;profile.push([L,s+r]);for(let i=1;i<=12;i++){const a=Math.PI+i*Math.PI/24;profile.push([L+r+r*Math.cos(a),s+r+r*Math.sin(a)]);}}
      else profile.push([L,s]);
      profile.push([end,s]);
      profile.forEach(([x,r])=>{for(let i=0;i<n;i++){const a=2*Math.PI*i/n;v.push([x,r*Math.cos(a),r*Math.sin(a)]);}});
      for(let j=0;j<profile.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+(i+1)%n,d=(j+1)*n+i;face(a,b,c,j>0&&j<profile.length-2);face(a,c,d,j>0&&j<profile.length-2);}
      const start=v.push([0,0,0])-1,finish=v.push([end,0,0])-1,k=(profile.length-1)*n;
      for(let i=0;i<n;i++){face(start,(i+1)%n,i);face(finish,k+i,k+(i+1)%n);}
    }else{
      const {a,b,w,t,r}=p,poly=[[0,0],[a,0],[a,t]];
      if(r>0){poly.push([t+r,t]);for(let i=1;i<=12;i++){let u=-Math.PI/2-i*Math.PI/24;poly.push([t+r+r*Math.cos(u),t+r+r*Math.sin(u)]);}}
      else poly.push([t,t]);
      poly.push([t,b],[0,b]);
      const n=poly.length;
      // Ear clipping of simple, counterclockwise L-profile, including curved inner corner.
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const inside=(p,a,b,c)=>cross(a,b,p)>=-1e-9&&cross(b,c,p)>=-1e-9&&cross(c,a,p)>=-1e-9;
      const indices=poly.map((_,i)=>i), tris=[];
      while(indices.length>3){let found=false;for(let j=0;j<indices.length;j++){const a=indices[(j+indices.length-1)%indices.length],b=indices[j],c=indices[(j+1)%indices.length];if(cross(poly[a],poly[b],poly[c])<=1e-9)continue;if(indices.some(k=>k!==a&&k!==b&&k!==c&&inside(poly[k],poly[a],poly[b],poly[c])))continue;tris.push([a,b,c]);indices.splice(j,1);found=true;break;}if(!found)throw Error("Cannot triangulate profile.");}
      tris.push(indices);for(const z of [-w/2,w/2])for(const [x,y] of poly)v.push([x,y,z]);
      for(const [a,b,c] of tris){face(c,b,a);face(a+n,b+n,c+n);}
      for(let i=0;i<n;i++){let j=(i+1)%n;face(i,j,j+n,i>=2&&i<n-2);face(i,j+n,i+n,i>=2&&i<n-2);}
    }
    return {v,f,hot};
  }
  function obj(m){return "# MFG Copilot visualization mesh; units mm; not validated for manufacturing\n"+m.v.map(v=>"v "+v.join(" ")).join("\n")+"\n"+m.f.map(f=>"f "+f.map(i=>i+1).join(" ")).join("\n")+"\n";}
  return {specs,validate,review,mesh,obj,stl:extras.stl,stats:extras.stats};
})();
if(typeof module!=='undefined')module.exports=Engine;
