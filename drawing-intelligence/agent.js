'use strict';
const Agent = (function createAgent(){
 const families={shaft:{title:"Two-section shaft",keys:["d1","d2","l1","l2","r"],match:/\b(?:two[- ]section (?:stepped )?shaft|two[- ]step(?:ped)? shaft)\b/i},shaft3:{title:"Three-section shaft",keys:["d1","d2","d3","l1","l2","l3","r"],match:/\b(?:three[- ]section (?:stepped )?shaft|three[- ]step(?:ped)? shaft)\b/i},bracket:{title:"Solid L bracket",keys:["a","b","w","t","r"],match:/\b(?:solid l[- ]?(?:shaped )?bracket|l[- ]shaped bracket|l bracket)\b/i},sleeve:{title:"Plain sleeve",keys:["od","id","length","r"],match:/\b(?:plain (?:cylindrical )?sleeve|plain bushing|through[- ]bore sleeve)\b/i}};
 const complex=/\b(?:keyway|threads?|threaded|holes?|slots?|welds?|gear(?:box|s)?|pump|assembly|assemblies|bearings?|grooves?)\b/i;
 const domain=/\b(?:shaft|bracket|sleeve|bushing|mechanical|engineering|manufacturing|component|bearing|gear|pump|weld|motor|plate|flange|bolt|fastener|stress|fatigue|crack|machin(?:e|ing)|assembly|tolerance|drawing)\b/i;
 const off=/\b(?:cat|dog|recipe|celebrity|movie|song|homework|football|selfie|weather)\b/i;
 const labelMap={d1:"d1 (first diameter)",d2:"d2 (second diameter)",d3:"d3 (third diameter)",l1:"l1 (first length)",l2:"l2 (second length)",l3:"l3 (third length)",a:"a (base length)",b:"b (vertical height)",w:"w (width)",t:"t (thickness)",od:"od (outer diameter)",id:"id (bore diameter)",length:"length (axial length)",r:"r (radius or chamfer; enter 0 only for a confirmed sharp edge)"};
 function local(text,previous={}){
  const value=String(text||"").trim();const combined=[previous.transcript||"",value].filter(Boolean).join("\n").slice(-10000);
  const base={mode:"local_text_rules",transcript:combined,dimensions_mm:{},observations:[],uncertainties:[],findings:[],family:"unsupported",material:"",load:""};
  if(!combined)return {...base,status:"needs_input",message:"Upload an engineering drawing or describe the component in text.",questions:["What component are you reviewing?"]};
  if(!domain.test(combined)){return {...base,status:off.test(combined)?"unrelated":"unclear",message:"Sorry, I cannot identify a manufacturing engineering problem from this text. Please provide a relevant drawing or describe the component and its intended use.",questions:[]}}
  const found=Object.keys(families).filter(k=>families[k].match.test(combined));
  if(complex.test(combined.replace(/\b(?:no|without)\s+(?:threads?|keyways?|holes?|slots?|grooves?)\b/gi,""))||found.length>1)return {...base,status:"unsupported_geometry",message:"This is an engineering-related request, but its features cannot be represented faithfully by the current geometry engine. I can collect evidence; no fabricated 3D model will be produced.",questions:["Please describe the component, its labeled views, dimensions, material, loads and intended function."]};
  if(found.length===0)return {...base,status:"clarification",message:"I recognize an engineering topic, but need the exact component geometry before I can build a model.",questions:["Is it a two-section shaft, three-section shaft, solid L bracket or plain sleeve? If different, describe the geometry."]};
  const family=found[0],spec=families[family],dimensions={};
  for(const key of spec.keys){const pattern=new RegExp("(?:^|[^a-zA-Z0-9_])"+key+"\\s*[:=]\\s*(\\d+(?:\\.\\d+)?)\\s*mm\\b","gi");const vals=[...combined.matchAll(pattern)].map(x=>Number(x[1]));if(vals.length&&vals.every(v=>v===vals[0])&&Number.isFinite(vals[0])&&vals[0]<=10000&&(key==="r"?vals[0]>=0:vals[0]>0))dimensions[key]=vals[0];else dimensions[key]=null;}
  const missing=spec.keys.filter(k=>dimensions[k]===null);
  const material=(combined.match(/(?:^|\n|;)\s*material\s*[:=]\s*([^\n;]{1,200})/i)||[])[1]||"";
  const load=(combined.match(/(?:^|\n|;)\s*(?:load|loading)\s*[:=]\s*([^\n;]{1,500})/i)||[])[1]||"";
  const questions=missing.map(k=>"Provide "+labelMap[k]+" in mm.");
  return {...base,family,dimensions_mm:dimensions,material,load,observations:[spec.title+" explicitly described"],status:missing.length?"clarification":"ready_for_confirmation",message:missing.length?"I need the following labels before reconstructing the geometry.":"All required geometry labels are present. Confirm them before generating the model. Material and loading remain necessary for physical validation.",questions};
 }
 function steps(report){
  if(!report||!report.original)return [];
  const sleeve=report.family==="sleeve",label=sleeve?"bore entrance chamfer":"transition radius";
  return [{title:"Reconstruct original",description:"Inspect the geometry generated from confirmed dimensions. No hidden features have been inferred.",view:"original"},{title:"Locate the concern",description:report.findings[0]?.risk||"Review transition geometry.",view:"risk"},{title:report.changed?"Visualize candidate modification":"Review existing transition",description:report.changed?"Change "+label+" from "+report.original.r+" to "+report.proposed.r+" mm. This is a geometric concept, not a validated optimum.":"No automatic modification was justified by the available geometry.",view:"proposal"},{title:"Verify before implementation",description:"Check material, load cases, tolerances, interfaces and applicable standards. Independently validate stresses, fatigue and manufacturing feasibility before use.",view:"verify"}];
 }
 return {families,local,steps};
})();
if(typeof module!=='undefined')module.exports=Agent;
